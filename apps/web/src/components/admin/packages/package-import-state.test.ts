import { describe, expect, it } from 'vitest';
import type { PackageImportReport } from '@atlas/shared';
import { fileProblem, hasCatalogChanges, importSummary, readyCount } from './package-import-state';

const item = (code: string, status: PackageImportReport['items'][number]['status']) => ({
  code,
  title: code,
  row: 2,
  status,
  packageId: null,
  messages: [],
});

const report = (patch: Partial<PackageImportReport> = {}): PackageImportReport => ({
  mode: 'preview',
  fileErrors: [],
  items: [item('a', 'ready'), item('b', 'error'), item('c', 'ready'), item('d', 'skipped')],
  catalog: { ports: [], cabinCategories: [], inclusionItems: [] },
  ...patch,
});

describe('importación de cruceros desde Excel', () => {
  it('resume los cruceros por estado, sin estados vacíos', () => {
    expect(importSummary(report())).toEqual([
      { status: 'ready', count: 2 },
      { status: 'skipped', count: 1 },
      { status: 'error', count: 1 },
    ]);
  });

  it('no deja crear si el archivo tiene problemas', () => {
    expect(readyCount(report())).toBe(2);
    expect(readyCount(report({ fileErrors: ['Falta la hoja "Cruceros".'] }))).toBe(0);
  });

  it('detecta si se agregará algo a los catálogos', () => {
    expect(hasCatalogChanges(report())).toBe(false);
    expect(
      hasCatalogChanges(
        report({ catalog: { ports: ['Cozumel (MX)'], cabinCategories: [], inclusionItems: [] } }),
      ),
    ).toBe(true);
  });

  it('revisa extensión y tamaño antes de subir', () => {
    const file = (name: string, size: number) => {
      const value = new File(['x'], name);
      Object.defineProperty(value, 'size', { value: size });
      return value;
    };
    expect(fileProblem(file('cruceros.xlsx', 1000))).toBeNull();
    expect(fileProblem(file('cruceros.csv', 1000))).toBe('notExcel');
    expect(fileProblem(file('CRUCEROS.XLSX', 6 * 1024 * 1024))).toBe('tooLarge');
  });
});
