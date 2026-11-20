/**
 * Binary test fixtures from `tests/fixtures/`, inlined by Vite so tests do not need Node APIs
 * (the renderer TypeScript project has no Node types).
 */
const inlined = import.meta.glob<string>('../../tests/fixtures/*.{png,jpg,webp,gif}', {
  eager: true,
  query: '?inline',
  import: 'default',
});

function decodeDataUrl(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binary = atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function readFixture(name: string): Uint8Array {
  const dataUrl = inlined[`../../tests/fixtures/${name}`];
  if (dataUrl === undefined) throw new Error(`Unknown fixture: ${name}`);
  return decodeDataUrl(dataUrl);
}
