import { test, expect } from '@playwright/test';
import { PDFDocument as NodePDFDocument } from 'pdf-lib';
import { PDFDocument } from 'pdf-lib';

async function makePdf(width: number, height: number): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.addPage([width, height]);
  return Buffer.from(await pdf.save());
}

test('PDF merger validates, reorders, merges and offers a local PDF download', async ({ page }) => {
  const first = await makePdf(100, 200);
  const second = await makePdf(300, 400);
  await page.goto('/tools/pdf-merger/?lang=en');
  await page.locator('#pm-files').setInputFiles([
    { name: 'first.pdf', mimeType: 'application/pdf', buffer: first },
    { name: 'second.pdf', mimeType: 'application/pdf', buffer: second }
  ]);
  await expect(page.locator('#pm-list li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Move second.pdf up' }).click();
  await expect(page.locator('#pm-list li').first()).toContainText('second.pdf');
  await page.locator('#pm-merge').click();
  await expect(page.locator('#pm-download')).toBeVisible();
  const href = await page.locator('#pm-download').getAttribute('href');
  expect(href).toMatch(/^blob:/);
  if (!href) throw new Error('Merged PDF download URL was not created');
  const mergedBytes = await page.evaluate(async (url) => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), href);
  const merged = await NodePDFDocument.load(new Uint8Array(mergedBytes));
  expect(merged.getPageCount()).toBe(2);
  expect(merged.getPage(0).getWidth()).toBe(300);
});

test('PDF merger rejects invalid files and clears the previous result when the list changes', async ({ page }) => {
  const pdf = await makePdf(100, 200);
  await page.goto('/tools/pdf-merger/?lang=en');
  await page.locator('#pm-files').setInputFiles([
    { name: 'one.pdf', mimeType: 'application/pdf', buffer: pdf },
    { name: 'two.pdf', mimeType: 'application/pdf', buffer: pdf }
  ]);
  await page.locator('#pm-merge').click();
  await expect(page.locator('#pm-download')).toBeVisible();
  await page.locator('#pm-files').setInputFiles({ name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from('bad') });
  await expect(page.locator('#pm-error')).toBeVisible();
  await expect(page.locator('#pm-download')).toBeHidden();
});
