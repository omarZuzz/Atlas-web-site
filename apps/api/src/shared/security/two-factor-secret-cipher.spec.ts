import { randomBytes } from 'node:crypto';
import { TwoFactorSecretCipher } from './two-factor-secret-cipher.js';

describe('TwoFactorSecretCipher', () => {
  const cipher = new TwoFactorSecretCipher(randomBytes(32).toString('hex'));

  it('cifra y descifra sin perder información', () => {
    const stored = cipher.encrypt('JBSWY3DPEHPK3PXP');
    expect(stored).not.toContain('JBSWY3DPEHPK3PXP');
    expect(cipher.decrypt(stored)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('usa un IV distinto en cada cifrado', () => {
    expect(cipher.encrypt('abc')).not.toBe(cipher.encrypt('abc'));
  });

  it('rechaza datos alterados', () => {
    const [version, iv, tag, data] = cipher.encrypt('abc').split(':');
    const bytes = Buffer.from(data ?? '', 'base64url');
    bytes[0] = (bytes[0] ?? 0) ^ 0xff;
    const tampered = [version, iv, tag, bytes.toString('base64url')].join(':');
    expect(() => cipher.decrypt(tampered)).toThrow();
  });

  it('exige una clave de 32 bytes', () => {
    expect(() => new TwoFactorSecretCipher('abcd')).toThrow();
  });
});
