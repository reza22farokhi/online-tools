import { test, expect } from '@playwright/test';

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==',
  'base64'
);

test('file to Base64 converts a local text file into a correct data URI', async ({ page }) => {
  await page.goto('/tools/file-to-base64/?lang=en');
  await page.locator('#fb-file').setInputFiles({
    name: 'base64-e2e.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('file-to-base64-e2e')
  });
  await expect(page.locator('#fb-workspace')).toBeVisible();
  await expect(page.locator('#fb-name')).toHaveText('base64-e2e.txt');
  await expect(page.locator('#fb-output')).toHaveValue(
    'data:text/plain;base64,' + Buffer.from('file-to-base64-e2e').toString('base64')
  );
  await expect(page.locator('#fb-copy')).toBeEnabled();
});

test('image resizer accepts a local image and produces a downloadable output blob', async ({ page }) => {
  await page.goto('/tools/image-resizer/?lang=en');
  await page.locator('#ir-file').setInputFiles({
    name: 'tiny.png',
    mimeType: 'image/png',
    buffer: tinyPng
  });
  await expect(page.locator('#ir-workspace')).toBeVisible();
  await expect(page.locator('#ir-preview')).toHaveJSProperty('naturalWidth', 2);
  await page.locator('#ir-process').click();
  await expect(page.locator('#ir-download')).toBeVisible();
  await expect(page.locator('#ir-download')).toHaveAttribute('href', /^blob:/);
  await expect(page.locator('#ir-download')).toHaveAttribute('download', /resized-2x2\.jpg/);
});

test('image compressor produces a downloadable compressed image', async ({ page }) => {
  await page.goto('/tools/image-compressor/?lang=en');
  await page.locator('#ic-file').setInputFiles({
    name: 'tiny.png',
    mimeType: 'image/png',
    buffer: tinyPng
  });
  await expect(page.locator('#ic-workspace')).toBeVisible();
  await expect(page.locator('#ic-preview')).toHaveJSProperty('naturalWidth', 2);
  await page.locator('#ic-process').click();
  await expect(page.locator('#ic-download')).toBeVisible();
  await expect(page.locator('#ic-download')).toHaveAttribute('href', /^blob:/);
  await expect(page.locator('#ic-download')).toHaveAttribute('download', /compressed-image\.jpg/);
  await expect(page.locator('#ic-new-size')).not.toHaveText('-');
});

test('image format converter produces a downloadable image in the selected format', async ({ page }) => {
  await page.goto('/tools/format-converter/?lang=en');
  await page.locator('#fc-file').setInputFiles({
    name: 'tiny.png',
    mimeType: 'image/png',
    buffer: tinyPng
  });
  await expect(page.locator('#fc-workspace')).toBeVisible();
  await expect(page.locator('#fc-preview')).toHaveJSProperty('naturalWidth', 2);
  await page.locator('#fc-format').selectOption('image/webp');
  await page.locator('#fc-process').click();
  await expect(page.locator('#fc-download')).toBeVisible();
  await expect(page.locator('#fc-download')).toHaveAttribute('href', /^blob:/);
  await expect(page.locator('#fc-download')).toHaveAttribute('download', /converted-image\.webp/);
});

test('QR code generator renders a real canvas for a URL', async ({ page }) => {
  await page.goto('/tools/qr-code-generator/?lang=en');
  await page.locator('#qr-input').fill('https://example.com/e2e');
  await page.locator('#generate-btn').click();
  await expect(page.locator('#qr-result')).toBeVisible();
  const dimensions = await page.locator('#qr-canvas').evaluate((canvas: HTMLCanvasElement) => ({
    width: canvas.width,
    height: canvas.height,
    dataLength: canvas.toDataURL('image/png').length
  }));
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.height).toBeGreaterThan(0);
  expect(dimensions.dataLength).toBeGreaterThan(100);
});

test('CSV and JSON converter transforms both directions', async ({ page }) => {
  await page.goto('/tools/csv-json-converter/?lang=en');
  await expect(page.locator('#cjc-out')).toHaveValue(/"name"/);
  await page.locator('.cjc-mode[data-mode="json2csv"]').click();
  await expect(page.locator('#cjc-out')).toHaveValue(/name,age/);
  await expect(page.locator('#cjc-copy')).toBeEnabled();
});
test('image resizer clears prior preview resources after an invalid replacement', async ({ page }) => {
  await page.goto('/tools/image-resizer/?lang=en');
  await page.locator('#ir-file').setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: tinyPng });
  await expect(page.locator('#ir-workspace')).toBeVisible();
  await page.locator('#ir-file').setInputFiles({ name: 'not-image.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
  await expect(page.locator('#ir-error')).toBeVisible();
  await expect(page.locator('#ir-workspace')).toBeHidden();
  await expect(page.locator('#ir-preview')).not.toHaveAttribute('src', /blob:/);
  await expect(page.locator('#ir-download')).not.toHaveAttribute('href', /blob:/);
});


test('file to Base64 clears previous output and disables copy after an invalid replacement', async ({ page }) => {
  await page.goto('/tools/file-to-base64/?lang=en');
  await page.locator('#fb-file').setInputFiles({
    name: 'valid.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('sensitive-output')
  });
  await expect(page.locator('#fb-output')).toHaveValue(/^data:text\/plain;base64,/);
  await expect(page.locator('#fb-copy')).toBeEnabled();
  await page.locator('#fb-file').setInputFiles({
    name: 'empty.txt',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(0)
  });
  await expect(page.locator('#fb-error')).toBeVisible();
  await expect(page.locator('#fb-output')).toHaveValue('');
  await expect(page.locator('#fb-copy')).toBeDisabled();
});

test('image format converter clears prior preview and download after an invalid replacement', async ({ page }) => {
  await page.goto('/tools/format-converter/?lang=en');
  await page.locator('#fc-file').setInputFiles({
    name: 'tiny.png',
    mimeType: 'image/png',
    buffer: tinyPng
  });
  await expect(page.locator('#fc-workspace')).toBeVisible();
  await page.locator('#fc-process').click();
  await expect(page.locator('#fc-download')).toBeVisible();
  await page.locator('#fc-file').setInputFiles({
    name: 'not-image.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image')
  });
  await expect(page.locator('#fc-error')).toBeVisible();
  await expect(page.locator('#fc-workspace')).toBeHidden();
  await expect(page.locator('#fc-preview')).not.toHaveAttribute('src', /blob:/);
  await expect(page.locator('#fc-download')).not.toHaveAttribute('href', /blob:/);
  await expect(page.locator('#fc-download')).toBeHidden();
});


test('image compressor clears stale preview and download after invalid replacement', async ({ page }) => {
  await page.goto('/tools/image-compressor/?lang=en');
  await page.locator('#ic-file').setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: tinyPng });
  await expect(page.locator('#ic-workspace')).toBeVisible();
  await page.locator('#ic-process').click();
  await expect(page.locator('#ic-download')).toBeVisible();
  await page.locator('#ic-file').setInputFiles({ name: 'not-image.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
  await expect(page.locator('#ic-error')).toBeVisible();
  await expect(page.locator('#ic-workspace')).toBeHidden();
  await expect(page.locator('#ic-preview')).not.toHaveAttribute('src', /blob:/);
  await expect(page.locator('#ic-download')).not.toHaveAttribute('href', /blob:/);
  await expect(page.locator('#ic-download')).toBeHidden();
});

test('file info ignores a pending hash after an invalid replacement', async ({ page }) => {
  await page.addInitScript(() => {
    const originalDigest = crypto.subtle.digest.bind(crypto.subtle);
    (window as any).__finishPendingDigest = undefined;
    crypto.subtle.digest = ((algorithm: AlgorithmIdentifier, data: BufferSource) =>
      new Promise((resolve) => {
        (window as any).__finishPendingDigest = () => originalDigest(algorithm, data).then(resolve);
      })) as typeof crypto.subtle.digest;
  });
  await page.goto('/tools/file-info/?lang=en');
  await page.locator('#fi-file').setInputFiles({
    name: 'pending.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('original file content')
  });
  await expect(page.locator('#fi-hash')).toHaveValue('Calculating hash...');
  await page.locator('#fi-file').setInputFiles({
    name: 'empty.txt',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(0)
  });
  await expect(page.locator('#fi-error')).toBeVisible();
  await expect(page.locator('#fi-hash')).toHaveValue('');
  await expect(page.locator('#fi-copy-hash')).toBeDisabled();
  await page.evaluate(async () => {
    await (window as any).__finishPendingDigest?.();
  });
  await expect(page.locator('#fi-hash')).toHaveValue('');
  await expect(page.locator('#fi-copy-hash')).toBeDisabled();
  await expect(page.locator('#fi-name')).toHaveText('-');
});



test('image resizer ignores a pending canvas export after an invalid replacement', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__finishPendingCanvasExport = undefined;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      (window as any).__finishPendingCanvasExport = () => callback(new Blob(['stale-image'], { type: 'image/jpeg' }));
    };
  });
  await page.goto('/tools/image-resizer/?lang=en');
  await page.locator('#ir-file').setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: tinyPng });
  await expect(page.locator('#ir-workspace')).toBeVisible();
  await page.locator('#ir-process').click();
  await expect.poll(() => page.evaluate(() => typeof (window as any).__finishPendingCanvasExport)).toBe('function');
  await page.locator('#ir-file').setInputFiles({ name: 'not-image.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
  await expect(page.locator('#ir-error')).toBeVisible();
  await page.evaluate(() => (window as any).__finishPendingCanvasExport?.());
  await expect(page.locator('#ir-workspace')).toBeHidden();
  await expect(page.locator('#ir-download')).toBeHidden();
  await expect(page.locator('#ir-download')).not.toHaveAttribute('href', /blob:/);
});


test('background remover cancels stale processing when a replacement file is selected', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: `export async function removeBackground() {
        return new Promise(resolve => {
          (window).__resolveBackgroundRemoval = () => resolve(new Blob(['stale-output'], { type: 'image/png' }));
        });
      }`
    });
  });
  await page.goto('/tools/background-remover/?lang=en');
  await page.locator('#br-file').setInputFiles({
    name: 'source.png',
    mimeType: 'image/png',
    buffer: tinyPng
  });
  await expect.poll(() => page.evaluate(() => typeof (window as any).__resolveBackgroundRemoval)).toBe('function');
  await page.locator('#br-file').setInputFiles({
    name: 'invalid.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image')
  });
  await expect(page.locator('#br-error')).toBeVisible();
  await expect(page.locator('#br-result')).toBeHidden();
  await page.evaluate(() => (window as any).__resolveBackgroundRemoval?.());
  await expect(page.locator('#br-result')).toBeHidden();
  await expect(page.locator('#br-download')).toBeDisabled();
  await expect(page.locator('#br-before')).not.toHaveAttribute('src', /blob:/);
  await expect(page.locator('#br-after')).not.toHaveAttribute('src', /blob:/);
});


test('color picker ignores a pending image load after an invalid replacement', async ({ page }) => {
  await page.addInitScript(() => {
    const NativeImage = window.Image;
    let firstImage: HTMLImageElement | undefined;
    class ControlledImage extends NativeImage {
      set src(value: string) {
        if (!firstImage) {
          firstImage = this;
          (window as any).__finishPendingColorImage = () => {
            Object.defineProperty(firstImage, 'naturalWidth', { configurable: true, value: 2 });
            Object.defineProperty(firstImage, 'naturalHeight', { configurable: true, value: 2 });
            firstImage?.dispatchEvent(new Event('load'));
          };
          return;
        }
        super.src = value;
      }
      get src() { return super.src; }
    }
    window.Image = ControlledImage as typeof Image;
  });
  await page.goto('/tools/color-picker/?lang=en');
  await page.locator('#cp-file').setInputFiles({ name: 'pending.png', mimeType: 'image/png', buffer: tinyPng });
  await expect.poll(() => page.evaluate(() => typeof (window as any).__finishPendingColorImage)).toBe('function');
  await page.locator('#cp-file').setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
  await expect(page.locator('#cp-error')).toBeVisible();
  await page.evaluate(() => (window as any).__finishPendingColorImage?.());
  await expect(page.locator('#cp-workspace')).toBeHidden();
  await expect(page.locator('#cp-upload-zone')).toBeVisible();
  await expect(page.locator('#cp-error')).toBeVisible();
});
