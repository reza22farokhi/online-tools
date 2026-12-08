import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { mergePdfDocuments } from '../../src/tools/file/pdf-merger/logic';

async function createPdf(width: number, height: number): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.addPage([width, height]);
  return pdf.save();
}

describe('PDF merger', () => {
  it('merges pages from multiple documents in the original file order', async () => {
    const first = await createPdf(100, 200);
    const second = await createPdf(300, 400);

    const mergedBytes = await mergePdfDocuments([first, second], await import('pdf-lib'));
    const merged = await PDFDocument.load(mergedBytes);

    expect(merged.getPageCount()).toBe(2);
    expect(merged.getPage(0).getWidth()).toBe(100);
    expect(merged.getPage(1).getWidth()).toBe(300);
  });

  it('rejects fewer than two input documents', async () => {
    const onlyPdf = await createPdf(100, 200);
    await expect(mergePdfDocuments([onlyPdf], await import('pdf-lib'))).rejects.toThrow('حداقل دو فایل PDF');
    await expect(mergePdfDocuments([], await import('pdf-lib'))).rejects.toThrow('حداقل دو فایل PDF');
  });

  it('rejects malformed PDF data with a safe validation error', async () => {
    await expect(mergePdfDocuments([new Uint8Array([1, 2, 3]), new Uint8Array([4, 5, 6])], await import('pdf-lib')))
      .rejects.toThrow('فایل PDF معتبر نیست');
  });


});

import { validatePdfFile, MAX_FILE_BYTES, MAX_TOTAL_BYTES } from '../../src/tools/file/pdf-merger/logic';

describe('PDF merger file validation', () => {
  it('accepts a valid PDF within the limits', () => {
    expect(validatePdfFile({ name: 'document.pdf', size: 1024, type: 'application/pdf' })).toBeNull();
  });

  it('rejects wrong extensions, empty files, oversized files and excessive file counts', () => {
    expect(validatePdfFile({ name: 'document.txt', size: 100 })).toContain('پسوند PDF');
    expect(validatePdfFile({ name: 'empty.pdf', size: 0 })).toContain('خالی');
    expect(validatePdfFile({ name: 'large.pdf', size: MAX_FILE_BYTES + 1 })).toContain('۲۵ مگابایت');
    expect(validatePdfFile({ name: 'next.pdf', size: 100 }, MAX_TOTAL_BYTES, 2)).toContain('۵۰ مگابایت');
    expect(validatePdfFile({ name: 'twenty-first.pdf', size: 100 }, 0, 20)).toContain('۲۰ فایل');
  });
});
