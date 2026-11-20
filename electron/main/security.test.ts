// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isAppUrl, secureWebPreferences, shouldBlockRequest } from './security';

const DEV_URL = 'http://localhost:5173';

describe('isAppUrl', () => {
  it('accepts file URLs', () => {
    expect(isAppUrl('file:///C:/app/index.html', undefined)).toBe(true);
  });

  it('accepts the dev server origin only in development', () => {
    expect(isAppUrl('http://localhost:5173/#/tools', DEV_URL)).toBe(true);
    expect(isAppUrl('http://localhost:5173/', undefined)).toBe(false);
  });

  it('rejects external and malformed URLs', () => {
    expect(isAppUrl('https://example.com', DEV_URL)).toBe(false);
    expect(isAppUrl('not a url', DEV_URL)).toBe(false);
  });
});

describe('shouldBlockRequest', () => {
  it('blocks every network request in production', () => {
    expect(shouldBlockRequest('https://fonts.googleapis.com/css', undefined)).toBe(true);
    expect(shouldBlockRequest('http://localhost:5173/', undefined)).toBe(true);
    expect(shouldBlockRequest('wss://example.com/socket', undefined)).toBe(true);
  });

  it('allows only the dev server in development', () => {
    expect(shouldBlockRequest('http://localhost:5173/src/main.tsx', DEV_URL)).toBe(false);
    expect(shouldBlockRequest('ws://localhost:5173/', DEV_URL)).toBe(false);
    expect(shouldBlockRequest('http://localhost:8080/', DEV_URL)).toBe(true);
    expect(shouldBlockRequest('https://example.com', DEV_URL)).toBe(true);
  });

  it('allows local, non-network schemes', () => {
    expect(shouldBlockRequest('file:///C:/app/index.html', undefined)).toBe(false);
    expect(shouldBlockRequest('data:image/png;base64,AAAA', undefined)).toBe(false);
    expect(shouldBlockRequest('devtools://devtools/bundled/inspector.html', undefined)).toBe(false);
  });
});

describe('secureWebPreferences', () => {
  it('enforces the Electron security baseline', () => {
    expect(secureWebPreferences('/preload.js')).toEqual({
      preload: '/preload.js',
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    });
  });
});
