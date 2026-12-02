import { zipSync } from 'fflate';

export type OutputFormat = 'jpeg' | 'png' | 'webp';
export type FitMode = 'stretch' | 'contain' | 'cover';

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
export const MAX_IMAGE_FILES = 10;
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

export const IMAGE_FORMAT_META: Record<OutputFormat, { mime: string; ext: string; label: string }> = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG' },
  png: { mime: 'image/png', ext: 'png', label: 'PNG' },
  webp: { mime: 'image/webp', ext: 'webp', label: 'WebP' }
};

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

export async function transformImage(
  file: Blob,
  options: {
    width: number;
    height: number;
    fit?: FitMode;
    background?: string;
    format: OutputFormat;
    quality?: number;
  }
) {
  const image = await loadImageFromBlob(file);
  const background = options.format === 'jpeg' ? (options.background || '#ffffff') : options.background;
  const canvas = drawImageToCanvas(image, options.width, options.height, options.fit || 'stretch', background);
  const meta = IMAGE_FORMAT_META[options.format];
  const blob = await canvasToBlob(
    canvas,
    meta.mime,
    options.format === 'png' ? undefined : (options.quality ?? 0.85)
  );
  return { blob, width: canvas.width, height: canvas.height, format: options.format };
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
