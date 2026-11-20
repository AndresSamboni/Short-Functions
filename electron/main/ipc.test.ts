// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createGetVersionHandler, isTrustedSender, UntrustedSenderError } from './ipc';

type SenderEvent = Parameters<typeof isTrustedSender>[0];

function eventFrom(url: string | undefined): SenderEvent {
  return { senderFrame: url === undefined ? null : { url } } as unknown as SenderEvent;
}

const DEV_URL = 'http://localhost:5173';

describe('isTrustedSender', () => {
  it('trusts the packaged renderer', () => {
    expect(isTrustedSender(eventFrom('file:///C:/app/out/renderer/index.html'), undefined)).toBe(
      true,
    );
  });

  it('trusts the dev server only when it is configured', () => {
    expect(isTrustedSender(eventFrom(`${DEV_URL}/`), DEV_URL)).toBe(true);
    expect(isTrustedSender(eventFrom(`${DEV_URL}/`), undefined)).toBe(false);
  });

  it('rejects external origins and missing frames', () => {
    expect(isTrustedSender(eventFrom('https://example.com'), DEV_URL)).toBe(false);
    expect(isTrustedSender(eventFrom(undefined), DEV_URL)).toBe(false);
  });
});

describe('app:getVersion handler', () => {
  it('returns the application version for trusted senders', () => {
    const getVersion = vi.fn(() => '0.1.0');
    const handler = createGetVersionHandler(getVersion, undefined);
    expect(handler(eventFrom('file:///index.html'))).toBe('0.1.0');
  });

  it('throws for untrusted senders without reading the version', () => {
    const getVersion = vi.fn(() => '0.1.0');
    const handler = createGetVersionHandler(getVersion, undefined);
    expect(() => handler(eventFrom('https://evil.example'))).toThrow(UntrustedSenderError);
    expect(getVersion).not.toHaveBeenCalled();
  });
});
