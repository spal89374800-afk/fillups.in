import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

type PdfJsModule = typeof import('pdfjs-dist');

let pdfjsPromise: Promise<PdfJsModule> | null = null;

export class PdfPasswordError extends Error {
  constructor() {
    super('This PDF is password protected. Please remove the password first.');
    this.name = 'PdfPasswordError';
  }
}

export async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then(module => {
      module.GlobalWorkerOptions.workerSrc = workerUrl;
      return module;
    });
  }
  return pdfjsPromise;
}

export async function loadPdf(file: File | Blob): Promise<PDFDocumentProxy> {
  const pdfjs = await getPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    return await pdfjs.getDocument({
      data,
      isEvalSupported: false,
      useWorkerFetch: true
    }).promise;
  } catch (error) {
    if (error && (error as { name?: string }).name === 'PasswordException') {
      throw new PdfPasswordError();
    }
    throw error;
  }
}

export function getPdfPageSize(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: 1 });
  return { width: viewport.width, height: viewport.height };
}

export async function renderPdfPageToCanvas(
  page: PDFPageProxy,
  scale: number,
  background = '#ffffff'
) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  await page.render({ canvasContext: context, viewport }).promise;
  return canvas;
}

export function parsePageRanges(input: string, pageCount: number): number[] {
  const trimmed = input.trim();
  if (!trimmed || /^all$/i.test(trimmed)) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const pages: number[] = [];
  const seen = new Set<number>();
  const add = (page: number) => {
    if (page < 1 || page > pageCount) {
      throw new Error(`Page ${page} does not exist. This PDF has ${pageCount} pages.`);
    }
    if (!seen.has(page)) {
      seen.add(page);
      pages.push(page);
    }
  };

  for (const token of trimmed.split(',')) {
    const part = token.trim();
    if (!part) continue;
    const range = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      let start = Number(range[1]);
      let end = Number(range[2]);
      if (start > end) [start, end] = [end, start];
      for (let page = start; page <= end; page += 1) add(page);
      continue;
    }
    if (/^\d+$/.test(part)) {
      add(Number(part));
      continue;
    }
    throw new Error(`Invalid page range "${part}". Use formats like 1-3, 5, 8-10.`);
  }

  if (!pages.length) throw new Error('No valid pages selected.');
  return pages;
}

export function parseSplitRanges(input: string, pageCount: number): number[][] {
  const parts = input.split(',').map(part => part.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Enter at least one page range.');
  return parts.map(part => parsePageRanges(part, pageCount));
}

export function friendlyPdfError(error: unknown) {
  if (error instanceof PdfPasswordError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'This PDF could not be processed.';
}
