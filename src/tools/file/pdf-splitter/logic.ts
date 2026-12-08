type PdfLibModule = typeof import('pdf-lib');
const PDF_LIB_CDN_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';
export const MAX_PDF_BYTES = 50 * 1024 * 1024;
export const MAX_PDF_PAGES = 5000;
export const MAX_SPLIT_OUTPUTS = 100;

export interface PdfPageRange { start: number; end: number; }
export interface SplitPdfOutput { range: PdfPageRange; bytes: Uint8Array; }

export function validatePdfFile(file: { name: string; size: number; type?: string }): string | null {
  if (!file || !file.name || !Number.isFinite(file.size) || file.size <= 0) return 'فایل خالی یا نامعتبر است.';
  if (!file.name.toLowerCase().endsWith('.pdf')) return 'فقط فایل‌هایی با پسوند PDF قابل انتخاب هستند.';
  if (file.type && file.type !== 'application/pdf' && file.type !== 'application/octet-stream') return 'نوع فایل PDF معتبر نیست.';
  if (file.size > MAX_PDF_BYTES) return 'حجم فایل نباید بیشتر از ۵۰ مگابایت باشد.';
  return null;
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, digit => {
    const index = PERSIAN_DIGITS.indexOf(digit);
    return String(index >= 0 ? index : ARABIC_DIGITS.indexOf(digit));
  });
}

/** Parse 1-based inclusive page ranges such as "1-3, 5, 8-10". */
export function parsePageRanges(input: string, pageCount: number): PdfPageRange[] {
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > MAX_PDF_PAGES) {
    throw new Error('تعداد صفحات سند معتبر نیست.');
  }
  const normalized = normalizeDigits(input).replace(/[،，]/g, ',').replace(/\s+/g, '');
  if (!normalized) throw new Error('حداقل یک بازه صفحه وارد کنید.');
  const parts = normalized.split(',');
  if (parts.length > MAX_SPLIT_OUTPUTS) throw new Error('حداکثر ۱۰۰ فایل خروجی می‌توانید ایجاد کنید.');
  const ranges = parts.map(part => {
    const match = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!match) throw new Error('قالب بازه صفحات نامعتبر است؛ نمونه: ۱-۳،۵،۸-۱۰');
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || end > pageCount) {
      throw new Error(`بازه صفحات باید بین ۱ تا ${pageCount} باشد و ابتدا از انتها بیشتر نباشد.`);
    }
    return { start, end };
  });
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index].start <= sorted[index - 1].end) {
      throw new Error('بازه‌های صفحات نباید هم‌پوشانی داشته باشند.');
    }
  }
  return ranges;
}

async function loadPdfLib(): Promise<PdfLibModule> {
  try {
    return await import(/* @vite-ignore */ PDF_LIB_CDN_URL) as PdfLibModule;
  } catch {
    throw new Error('بارگذاری موتور PDF از CDN ناموفق بود. اتصال اینترنت را بررسی کنید.');
  }
}

/** Read the page count without uploading the document. */
export async function getPdfPageCount(bytes: Uint8Array, pdfLib?: PdfLibModule): Promise<number> {
  if (!(bytes instanceof Uint8Array) || bytes.length < 8 || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') {
    throw new Error('فایل PDF معتبر نیست یا رمزگذاری شده است.');
  }
  const { PDFDocument } = pdfLib ?? await loadPdfLib();
  try {
    const source = await PDFDocument.load(bytes, { updateMetadata: false });
    const count = source.getPageCount();
    if (count < 1 || count > MAX_PDF_PAGES) throw new Error('تعداد صفحات سند باید بین ۱ تا ۵۰۰۰ باشد.');
    return count;
  } catch (error) {
    if (error instanceof Error && error.message.includes('۵۰۰۰')) throw error;
    throw new Error('فایل PDF معتبر نیست یا رمزگذاری شده است.');
  }
}

/** Extract each requested inclusive page range into a separate PDF in memory. */
export async function splitPdfByRanges(
  bytes: Uint8Array,
  ranges: PdfPageRange[],
  pdfLib?: PdfLibModule
): Promise<SplitPdfOutput[]> {
  if (!(bytes instanceof Uint8Array) || bytes.length < 8 || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') {
    throw new Error('فایل PDF معتبر نیست یا رمزگذاری شده است.');
  }
  if (!Array.isArray(ranges) || ranges.length === 0 || ranges.length > MAX_SPLIT_OUTPUTS) {
    throw new Error('تعداد بازه‌های خروجی معتبر نیست.');
  }
  const { PDFDocument } = pdfLib ?? await loadPdfLib();
  try {
    const source = await PDFDocument.load(bytes, { updateMetadata: false });
    const pageCount = source.getPageCount();
    if (pageCount > MAX_PDF_PAGES) throw new Error('تعداد صفحات سند از سقف ۵۰۰۰ صفحه بیشتر است.');
    const validatedRanges = parsePageRanges(ranges.map(range => range.start === range.end ? String(range.start) : `${range.start}-${range.end}`).join(','), pageCount);
    const outputs: SplitPdfOutput[] = [];
    for (const range of validatedRanges) {
      const output = await PDFDocument.create();
      const indices = Array.from({ length: range.end - range.start + 1 }, (_, index) => range.start - 1 + index);
      const pages = await output.copyPages(source, indices);
      pages.forEach(page => output.addPage(page));
      outputs.push({ range, bytes: await output.save({ useObjectStreams: true }) });
    }
    return outputs;
  } catch (error) {
    if (error instanceof Error && /بازه|صفحات|خروجی|سقف/.test(error.message)) throw error;
    throw new Error('فایل PDF معتبر نیست یا رمزگذاری شده است.');
  }
}
