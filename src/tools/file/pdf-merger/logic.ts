export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
export const MAX_FILES = 20;
export const MAX_PAGES = 5000;

type PdfLibModule = typeof import('pdf-lib');
const PDF_LIB_CDN_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';

export interface PdfFileLike {
  name: string;
  size: number;
  type?: string;
}

export function validatePdfFile(file: PdfFileLike, currentTotalBytes = 0, currentCount = 0): string | null {
  if (!file || typeof file.name !== 'string' || !Number.isFinite(file.size) || file.size <= 0) {
    return 'فایل خالی یا نامعتبر است.';
  }
  if (!file.name.toLowerCase().endsWith('.pdf')) return 'فقط فایل‌هایی با پسوند PDF قابل انتخاب هستند.';
  if (file.type && file.type !== 'application/pdf' && file.type !== 'application/octet-stream') {
    return 'نوع فایل PDF معتبر نیست.';
  }
  if (file.size > MAX_FILE_BYTES) return 'حجم هر فایل نباید بیشتر از ۲۵ مگابایت باشد.';
  if (currentTotalBytes + file.size > MAX_TOTAL_BYTES) return 'مجموع حجم فایل‌ها نباید بیشتر از ۵۰ مگابایت باشد.';
  if (currentCount >= MAX_FILES) return 'حداکثر ۲۰ فایل را می‌توانید هم‌زمان ادغام کنید.';
  return null;
}

async function loadPdfLib(): Promise<PdfLibModule> {
  try {
    // Load the large PDF engine only after the user starts merging; file data never leaves the browser.
    return await import(/* @vite-ignore */ PDF_LIB_CDN_URL) as PdfLibModule;
  } catch {
    throw new Error('بارگذاری موتور ادغام PDF از CDN ناموفق بود. اتصال اینترنت را بررسی کنید.');
  }
}

/** Merge PDF byte arrays in the supplied order. Processing stays in the caller's browser. */
export async function mergePdfDocuments(documents: Uint8Array[], pdfLib?: PdfLibModule): Promise<Uint8Array> {
  if (!Array.isArray(documents) || documents.length < 2) {
    throw new Error('حداقل دو فایل PDF برای ادغام انتخاب کنید.');
  }
  if (documents.length > MAX_FILES) throw new Error('حداکثر ۲۰ فایل را می‌توانید هم‌زمان ادغام کنید.');

  const { PDFDocument } = pdfLib ?? await loadPdfLib();
  const merged = await PDFDocument.create();
  let totalPages = 0;
  for (const bytes of documents) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 8 || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') {
      throw new Error('فایل PDF معتبر نیست یا رمزگذاری شده است.');
    }
    try {
      const source = await PDFDocument.load(bytes, { updateMetadata: false });
      const pageIndices = source.getPageIndices();
      totalPages += pageIndices.length;
      if (totalPages > MAX_PAGES) throw new Error('تعداد صفحات از سقف ۵۰۰۰ صفحه بیشتر است.');
      const pages = await merged.copyPages(source, pageIndices);
      for (const page of pages) merged.addPage(page);
    } catch (error) {
      if (error instanceof Error && error.message.includes('۵۰۰۰')) throw error;
      throw new Error('فایل PDF معتبر نیست یا رمزگذاری شده است.');
    }
  }
  return merged.save({ useObjectStreams: true });
}
