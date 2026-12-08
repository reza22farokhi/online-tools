import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { getPdfPageCount, parsePageRanges, splitPdfByRanges, validatePdfFile, MAX_PDF_BYTES } from '../../src/tools/file/pdf-splitter/logic';

async function createPdf(pageCount: number): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  for (let index = 0; index < pageCount; index += 1) pdf.addPage([100 + index, 200 + index]);
  return pdf.save();
}

describe('PDF splitter file validation', () => {
  it('accepts a PDF within the size limit and rejects invalid or oversized files', () => {
    expect(validatePdfFile({ name: 'document.pdf', size: 1024, type: 'application/pdf' })).toBeNull();
    expect(validatePdfFile({ name: 'notes.txt', size: 100 })).toContain('پسوند PDF');
    expect(validatePdfFile({ name: 'empty.pdf', size: 0 })).toContain('خالی');
    expect(validatePdfFile({ name: 'large.pdf', size: MAX_PDF_BYTES + 1 })).toContain('۵۰ مگابایت');
  });
});

describe('PDF splitter page range parsing', () => {
  it('parses comma-separated single pages and inclusive ranges', () => {
    expect(parsePageRanges('1-3, 5, 8-10', 12)).toEqual([
      { start: 1, end: 3 }, { start: 5, end: 5 }, { start: 8, end: 10 }
    ]);
  });

  it('normalizes Persian and Arabic numerals', () => {
    expect(parsePageRanges('۱-۳, ۵', 12)).toEqual([{ start: 1, end: 3 }, { start: 5, end: 5 }]);
    expect(parsePageRanges('۱-۳،۵،۸-۱۰', 12)).toEqual([{ start: 1, end: 3 }, { start: 5, end: 5 }, { start: 8, end: 10 }]);
    expect(parsePageRanges('٢-٤', 12)).toEqual([{ start: 2, end: 4 }]);
  });

  it('rejects empty, malformed, descending, out-of-bounds, and overlapping ranges', () => {
    for (const value of ['', '1,,3', '3-1', '0', '1-13', '1-3,3-4', 'one']) {
      expect(() => parsePageRanges(value, 12), value).toThrow();
    }
  });
});

describe('PDF splitter', () => {
  it('creates one valid PDF per requested range and preserves page order', async () => {
    const source = await createPdf(5);
    const outputs = await splitPdfByRanges(source, [{ start: 1, end: 2 }, { start: 4, end: 5 }], await import('pdf-lib'));
    expect(outputs).toHaveLength(2);
    const first = await PDFDocument.load(outputs[0].bytes);
    const second = await PDFDocument.load(outputs[1].bytes);
    expect(first.getPageCount()).toBe(2);
    expect(first.getPage(0).getWidth()).toBe(100);
    expect(first.getPage(1).getWidth()).toBe(101);
    expect(second.getPageCount()).toBe(2);
    expect(second.getPage(0).getWidth()).toBe(103);
    expect(second.getPage(1).getWidth()).toBe(104);
  });

  it('reads the page count from a valid PDF', async () => {
    expect(await getPdfPageCount(await createPdf(3), await import('pdf-lib'))).toBe(3);
  });

  it('rejects malformed PDF bytes and an empty range list', async () => {
    await expect(splitPdfByRanges(new Uint8Array([1, 2, 3]), [{ start: 1, end: 1 }], await import('pdf-lib'))).rejects.toThrow();
    await expect(splitPdfByRanges(await createPdf(1), [], await import('pdf-lib'))).rejects.toThrow();
  });
});
