import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

async function makePdf(pageCount: number): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  for (let index = 0; index < pageCount; index += 1) pdf.addPage([100 + index, 200 + index]);
  return Buffer.from(await pdf.save());
}

test('PDF splitter extracts multiple page ranges into separate local downloads', async ({ page }) => {
  const source = await makePdf(5);
  await page.goto('/tools/pdf-splitter/?lang=en');
  await page.locator('#ps-file').setInputFiles({ name: 'source.pdf', mimeType: 'application/pdf', buffer: source });
  await expect(page.locator('#ps-pages')).toContainText('5 pages');
  await page.locator('#ps-ranges').fill('1-2, 4-5');
  await page.locator('#ps-split').click();
  await expect(page.locator('#ps-output-list a')).toHaveCount(2);
  const firstHref = await page.locator('#ps-output-list a').first().getAttribute('href');
  expect(firstHref).toMatch(/^blob:/);
  if (!firstHref) throw new Error('First split PDF download URL was not created');
  const firstBytes = await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), firstHref);
  const firstPdf = await PDFDocument.load(new Uint8Array(firstBytes));
  expect(firstPdf.getPageCount()).toBe(2);
  expect(firstPdf.getPage(0).getWidth()).toBe(100);
  expect(firstPdf.getPage(1).getWidth()).toBe(101);
});

test('PDF splitter rejects overlapping and out-of-range pages', async ({ page }) => {
  const source = await makePdf(3);
  await page.goto('/tools/pdf-splitter/?lang=en');
  await page.locator('#ps-file').setInputFiles({ name: 'source.pdf', mimeType: 'application/pdf', buffer: source });
  await expect(page.locator('#ps-pages')).toContainText('3 pages');
  await page.locator('#ps-ranges').fill('1-2, 2-3');
  await page.locator('#ps-split').click();
  await expect(page.locator('#ps-error')).toContainText('must not overlap');
  await page.locator('#ps-ranges').fill('1-4');
  await page.locator('#ps-split').click();
  await expect(page.locator('#ps-error')).toBeVisible();
});

test('PDF splitter clears selected files and previous output safely', async ({ page }) => {
  const source = await makePdf(2);
  await page.goto('/tools/pdf-splitter/');
  await page.locator('#ps-file').setInputFiles({ name: 'source.pdf', mimeType: 'application/pdf', buffer: source });
  await expect(page.locator('#ps-pages')).toContainText('2');
  await page.locator('#ps-clear').click();
  await expect(page.locator('#ps-file-info')).toBeHidden();
  await expect(page.locator('#ps-split')).toBeDisabled();
});

test('PDF splitter guide is available in both languages with FAQ structured data', async ({ page }) => {
  const fa = await page.goto('/blog/pdf-splitter-guide/');
  expect(fa?.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('تقسیم PDF');
  await expect(page.locator('script[type="application/ld+json"][data-jsonld-lang="fa"]')).toHaveCount(3);
  const en = await page.goto('/en/blog/pdf-splitter-guide/');
  expect(en?.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('PDF Splitter Guide');
  await expect(page.locator('script[type="application/ld+json"][data-jsonld-lang="en"]')).toHaveCount(3);
});
