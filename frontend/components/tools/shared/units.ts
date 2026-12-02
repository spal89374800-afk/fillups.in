export type Unit = 'px' | 'inch' | 'cm' | 'mm' | 'pt' | 'pc';

export const UNIT_LABELS: Record<Unit, string> = {
  px: 'px',
  inch: 'inch',
  cm: 'cm',
  mm: 'mm',
  pt: 'pt',
  pc: 'pc'
};

export const UNIT_OPTIONS: Unit[] = ['px', 'inch', 'cm', 'mm', 'pt', 'pc'];

/** 1 inch = 72 pt = 6 pc = 2.54 cm = 25.4 mm. */
export function unitToPixels(value: number, unit: Unit, dpi: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const safeDpi = Number.isFinite(dpi) && dpi > 0 ? dpi : 72;
  switch (unit) {
    case 'px':
      return Math.round(value);
    case 'inch':
      return Math.round(value * safeDpi);
    case 'cm':
      return Math.round((value / 2.54) * safeDpi);
    case 'mm':
      return Math.round((value / 25.4) * safeDpi);
    case 'pt':
      return Math.round((value / 72) * safeDpi);
    case 'pc':
      return Math.round((value / 6) * safeDpi);
    default:
      return Math.round(value);
  }
}

export function pixelsToUnit(px: number, unit: Unit, dpi: number): number {
  if (!Number.isFinite(px) || px <= 0) return 0;
  const safeDpi = Number.isFinite(dpi) && dpi > 0 ? dpi : 72;
  switch (unit) {
    case 'px':
      return Math.round(px);
    case 'inch':
      return Number((px / safeDpi).toFixed(2));
    case 'cm':
      return Number(((px / safeDpi) * 2.54).toFixed(2));
    case 'mm':
      return Number(((px / safeDpi) * 25.4).toFixed(1));
    case 'pt':
      return Number(((px / safeDpi) * 72).toFixed(2));
    case 'pc':
      return Number(((px / safeDpi) * 6).toFixed(2));
    default:
      return Math.round(px);
  }
}

export type PhotoPreset = {
  id: string;
  label: string;
  unit: Unit;
  width: number;
  height: number;
  dpi: number;
};

export const PHOTO_PRESETS: PhotoPreset[] = [
  { id: 'govt-photo', label: 'Govt Photo 200 × 230 px', unit: 'px', width: 200, height: 230, dpi: 72 },
  { id: 'signature', label: 'Signature 140 × 60 px', unit: 'px', width: 140, height: 60, dpi: 72 },
  { id: 'passport-px', label: 'Passport 413 × 531 px', unit: 'px', width: 413, height: 531, dpi: 72 },
  { id: 'square-600', label: 'Square 600 × 600 px', unit: 'px', width: 600, height: 600, dpi: 72 },
  { id: 'hd-1080', label: 'HD 1080 × 1080 px', unit: 'px', width: 1080, height: 1080, dpi: 72 },
  { id: 'passport-cm', label: 'Passport 3.5 × 4.5 cm', unit: 'cm', width: 3.5, height: 4.5, dpi: 300 },
  { id: 'square-2in', label: '2 × 2 inch', unit: 'inch', width: 2, height: 2, dpi: 300 }
];
