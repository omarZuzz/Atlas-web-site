import { SanitizeHtmlSvgSanitizer } from './sanitize-html-svg.sanitizer.js';

const sanitizer = new SanitizeHtmlSvgSanitizer();

describe('SanitizeHtmlSvgSanitizer (RNF-CRU-04)', () => {
  it('quita <script> con su contenido y los atributos de eventos (criterio 4)', () => {
    const clean = sanitizer.sanitize(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(2)</script><rect width="10" height="10" onclick="x()" fill="#123"/></svg>',
    );
    expect(clean).not.toMatch(/script|alert|onload|onclick/i);
    expect(clean).toContain('viewBox="0 0 10 10"');
    expect(clean).toContain('fill="#123"');
  });

  it('quita foreignObject, enlaces javascript: y referencias externas', () => {
    const clean = sanitizer.sanitize(
      '<svg><foreignObject><iframe src="https://x"></iframe></foreignObject><a href="javascript:alert(1)"><text>x</text></a><use href="https://evil/x.svg#a"/><use href="#logo"/><image href="https://evil/p.png"/></svg>',
    );
    expect(clean).not.toMatch(/foreignObject|iframe|javascript|evil/i);
    expect(clean).toContain('<use href="#logo"');
  });

  it('conserva mayúsculas de SVG (linearGradient) y descarta estilos con url()', () => {
    const clean = sanitizer.sanitize(
      '<svg><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect style="fill:url(https://evil)"/><style>@import url(https://evil);</style></svg>',
    );
    expect(clean).toContain('<linearGradient id="g">');
    expect(clean).not.toMatch(/evil|@import/);
  });
});
