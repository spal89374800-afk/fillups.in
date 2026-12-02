import { zipSync } from 'fflate';

export type OutputFormat = 'jpeg' | 'jpg' | 'png' | 'webp' | 'gif' | 'bmp' | 'pdf';
export type FitMode = 'stretch' | 'contain' | 'cover';
export type PdfPageSize = 'auto' | 'a4' | 'letter';

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
export const MAX_IMAGE_FILES = 10;
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

export const IMAGE_FORMAT_META: Record<OutputFormat, { mime: string; ext: string; label: string }> = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG' },
  jpg: { mime: 'image/jpeg', ext: 'jpeg', label: 'JPEG' },
  png: { mime: 'image/png', ext: 'png', label: 'PNG' },
  webp: { mime: 'image/webp', ext: 'webp', label: 'WebP' },
  gif: { mime: 'image/gif', ext: 'gif', label: 'GIF' },
  bmp: { mime: 'image/bmp', ext: 'bmp', label: 'BMP' },
  pdf: { mime: 'application/pdf', ext: 'pdf', label: 'PDF' }
};

/** Formats where empty space must be painted white instead of left transparent. */
const OPAQUE_FORMATS: OutputFormat[] = ['jpeg', 'jpg', 'gif', 'bmp', 'pdf'];

/** Formats where changing JPEG-style quality actually changes the output size. */
const QUALITY_FORMATS: OutputFormat[] = ['jpeg', 'jpg', 'webp', 'pdf'];

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function clampInt(value: number, min = 1, max = 12000) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function baseNameOf(name: string) {
  const index = name.lastIndexOf('.');
  return index > 0 ? name.slice(0, index) : name;
}

export function extensionOf(name: string) {
  const index = name.lastIndexOf('.');
  return index > 0 ? name.slice(index + 1).toLowerCase() : '';
}

export function formatForSource(type: string): OutputFormat {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  return 'jpeg';
}

export function isSupportedImage(file: File) {
  return ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    || /\.(jpe?g|png|webp)$/i.test(file.name);
}

export function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be read.'));
    };
    image.src = url;
  });
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('The browser could not encode this image.'));
    }, mime, quality);
  });
}

export function paintCanvasBackground(canvas: HTMLCanvasElement, background?: string) {
  if (!background) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

export function drawImageToCanvas(
  image: CanvasImageSource & { width?: number; height?: number },
  width: number,
  height: number,
  fit: FitMode = 'stretch',
  background?: string
) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  const sourceWidth = Number((image as { naturalWidth?: number }).naturalWidth ?? (image as { width?: number }).width ?? canvas.width);
  const sourceHeight = Number((image as { naturalHeight?: number }).naturalHeight ?? (image as { height?: number }).height ?? canvas.height);

  if (fit === 'stretch' || !sourceWidth || !sourceHeight) {
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  if (fit === 'contain') {
    const scale = Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight);
    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;
    context.drawImage(image, (canvas.width - drawWidth) / 2, (canvas.height - drawHeight) / 2, drawWidth, drawHeight);
    return canvas;
  }

  const scale = Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  context.drawImage(image, (canvas.width - drawWidth) / 2, (canvas.height - drawHeight) / 2, drawWidth, drawHeight);
  return canvas;
}

/** Small, dependency-free 24-bit BMP encoder for browsers that cannot toBlob('image/bmp'). */
function canvasToBmpBlob(canvas: HTMLCanvasElement): Blob {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  const rowSize = Math.floor((width * 3 + 3) / 4) * 4;
  const pixelBytes = rowSize * height;
  const buffer = new ArrayBuffer(54 + pixelBytes);
  const view = new DataView(buffer);

  view.setUint8(0, 0x42);
  view.setUint8(1, 0x4d);
  view.setUint32(2, 54 + pixelBytes, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelBytes, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);

  for (let y = height - 1; y >= 0; y -= 1) {
    const destinationRow = height - 1 - y;
    for (let x = 0; x < width; x += 1) {
      const source = (y * width + x) * 4;
      const destination = 54 + destinationRow * rowSize + x * 3;
      view.setUint8(destination, data[source + 2]);
      view.setUint8(destination + 1, data[source + 1]);
      view.setUint8(destination + 2, data[source]);
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/** Single-frame GIF. gifenc is loaded only when the user actually picks GIF. */
async function canvasToGifBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const palette = quantize(data, 256, { format: 'rgb565' });
  const indexed = applyPalette(data, palette);
  const gif = GIFEncoder();
  gif.writeFrame(indexed, width, height, { palette });
  gif.finish();
  const bytes = gif.bytes();
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}

/** Single-page PDF. pdf-lib is loaded only when the user actually picks PDF. */
async function canvasToPdfBlob(canvas: HTMLCanvasElement, options: { dpi?: number; pageSize?: PdfPageSize; quality?: number }) {
  const { PDFDocument } = await import('pdf-lib');
  const jpeg = await canvasToBlob(canvas, 'image/jpeg', options.quality ?? 0.92);
  const output = await PDFDocument.create();
  const image = await output.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
  const dpi = options.dpi && options.dpi > 0 ? options.dpi : 72;
  let pageWidth: number;
  let pageHeight: number;

  if (options.pageSize === 'a4') {
    [pageWidth, pageHeight] = [595.28, 841.89];
  } else if (options.pageSize === 'letter') {
    [pageWidth, pageHeight] = [612, 792];
  } else {
    pageWidth = (image.width / dpi) * 72;
    pageHeight = (image.height / dpi) * 72;
  }

  const scale = Math.min(pageWidth / image.width, pageHeight / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const page = output.addPage([pageWidth, pageHeight]);
  page.drawImage(image, {
    x: (pageWidth - drawWidth) / 2,
    y: (pageHeight - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight
  });
  const saved = await output.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

export type EncodeOptions = {
  quality?: number;
  dpi?: number;
  pdfPageSize?: PdfPageSize;
};

/** One encoder entry point so every tool downloads the right file type. */
export async function encodeCanvas(canvas: HTMLCanvasElement, format: OutputFormat, options: EncodeOptions = {}) {
  switch (format) {
    case 'jpeg':
    case 'jpg':
      return canvasToBlob(canvas, 'image/jpeg', options.quality ?? 0.9);
    case 'png':
      return canvasToBlob(canvas, 'image/png');
    case 'webp':
      return canvasToBlob(canvas, 'image/webp', options.quality ?? 0.9);
    case 'gif':
      return canvasToGifBlob(canvas);
    case 'bmp':
      return canvasToBmpBlob(canvas);
    case 'pdf':
      return canvasToPdfBlob(canvas, {
        dpi: options.dpi,
        pageSize: options.pdfPageSize,
        quality: options.quality
      });
    default:
      throw new Error('Unsupported output format.');
  }
}

export type ResizeImageOptions = {
  width: number;
  height: number;
  fit?: FitMode;
  background?: string;
  format: OutputFormat;
  quality?: number;
  dpi?: number;
  pdfPageSize?: PdfPageSize;
  targetBytes?: number | null;
};

/**
 * Draw an image to an exact size, then try to reach an optional byte target.
 * If the target cannot be reached, the real size is returned with targetMissed.
 */
export async function resizeImageWithTarget(file: Blob, options: ResizeImageOptions) {
  const image = await loadImageFromBlob(file);
  const background = OPAQUE_FORMATS.includes(options.format)
    ? (options.background || '#ffffff')
    : options.background;
  const fit = options.fit || 'stretch';
  const baseCanvas = drawImageToCanvas(image, options.width, options.height, fit, background);
  const quality = options.quality ?? 0.9;
  const encode = (canvas: HTMLCanvasElement, usedQuality: number) => encodeCanvas(canvas, options.format, {
    quality: usedQuality,
    dpi: options.dpi,
    pdfPageSize: options.pdfPageSize
  });

  let finalCanvas = baseCanvas;
  let blob = await encode(baseCanvas, quality);
  let usedQuality = quality;
  let targetMissed = false;

  if (options.targetBytes && options.targetBytes > 0) {
    if (QUALITY_FORMATS.includes(options.format)) {
      let low = 0.05;
      let high = 1;
      let best: Blob | null = null;
      let bestQuality = quality;
      for (let step = 0; step < 8; step += 1) {
        const mid = (low + high) / 2;
        const candidate = await encode(baseCanvas, mid);
        if (candidate.size <= options.targetBytes) {
          best = candidate;
          bestQuality = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      if (best) {
        blob = best;
        usedQuality = bestQuality;
      }
    }

    if (blob.size > options.targetBytes) {
      let scale = 1;
      for (let step = 0; step < 8; step += 1) {
        scale *= 0.88;
        const nextWidth = Math.max(40, Math.round(baseCanvas.width * scale));
        const nextHeight = Math.max(40, Math.round(baseCanvas.height * scale));
        const scaledCanvas = drawImageToCanvas(image, nextWidth, nextHeight, fit, background);
        const candidate = await encode(scaledCanvas, Math.min(usedQuality, 0.82));
        if (candidate.size < blob.size) {
          blob = candidate;
          finalCanvas = scaledCanvas;
        }
        if (blob.size <= options.targetBytes) break;
      }
    }

    targetMissed = blob.size > options.targetBytes;
  }

  return {
    blob,
    width: finalCanvas.width,
    height: finalCanvas.height,
    format: options.format,
    targetMissed
  };
}

export async function transformImage(
  file: Blob,
  options: {
    width: number;
    height: number;
    fit?: FitMode;
    background?: string;
    format: OutputFormat;
    quality?: number;
    dpi?: number;
    pdfPageSize?: PdfPageSize;
    targetBytes?: number | null;
  }
) {
  const result = await resizeImageWithTarget(file, options);
  return {
    blob: result.blob,
    width: result.width,
    height: result.height,
    format: result.format
  };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadZip(entries: Array<{ name: string; blob: Blob }>, zipName: string) {
  const files: Record<string, Uint8Array> = {};
  for (const entry of entries) {
    files[entry.name] = new Uint8Array(await entry.blob.arrayBuffer());
  }
  const zipped = zipSync(files, { level: 0 });
  downloadBlob(new Blob([zipped], { type: 'application/zip' }), zipName);
}

export function validateImageFiles(files: File[]) {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const file of files) {
    if (!isSupportedImage(file)) {
      errors.push(`${file.name}: only JPG, PNG or WebP is supported.`);
      continue;
    }
    if (file.size === 0) {
      errors.push(`${file.name}: file is empty.`);
      continue;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      errors.push(`${file.name}: larger than 25 MB.`);
      continue;
    }
    accepted.push(file);
  }
  return { accepted, errors };
}
