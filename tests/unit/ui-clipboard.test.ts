import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText } from '../../src/lib/ui';

const originalSecureContext = Object.getOwnPropertyDescriptor(window, 'isSecureContext');
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

function configureClipboard(secure: boolean, writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(window, 'isSecureContext', {
    configurable: true,
    value: secure
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText }
  });
}

afterEach(() => {
  if (originalSecureContext) {
    Object.defineProperty(window, 'isSecureContext', originalSecureContext);
  } else {
    Reflect.deleteProperty(window, 'isSecureContext');
  }
  if (originalClipboard) {
    Object.defineProperty(navigator, 'clipboard', originalClipboard);
  } else {
    Reflect.deleteProperty(navigator, 'clipboard');
  }
  vi.restoreAllMocks();
});

describe('copyText', () => {
  it('copies text through the Clipboard API in a secure context', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    configureClipboard(true, writeText);

    await expect(copyText('sensitive-but-local-test')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledOnce();
    expect(writeText).toHaveBeenCalledWith('sensitive-but-local-test');
  });

  it('returns false without attempting a legacy copy in an insecure context', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    configureClipboard(false, writeText);

    await expect(copyText('plain text')).resolves.toBe(false);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('returns false when the browser rejects the clipboard write', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('permission denied'));
    configureClipboard(true, writeText);

    await expect(copyText('plain text')).resolves.toBe(false);
  });

  it('rejects empty content without calling the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    configureClipboard(true, writeText);

    await expect(copyText('')).resolves.toBe(false);
    expect(writeText).not.toHaveBeenCalled();
  });
});
