import { expect, it } from 'vitest';
import quelltext from '@/domain/aenderungen.ts?raw';

it('src/domain/aenderungen.ts hat keine Imports (wird von scripts/update-test/sicht.mjs direkt mit Node geladen)', () => {
  const text = quelltext.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
  expect(text).toContain('AENDERUNGEN');
  expect(text).not.toMatch(/^\s*import\b|\bimport\s*\(|\brequire\s*\(|^\s*export\b[^;=]*\bfrom\s*['"]/m);
});
