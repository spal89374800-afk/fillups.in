export type Unit = 'px' | 'cm' | 'inch' | 'mm';

export const UNIT_LABELS: Record<Unit, string> = {
  px: 'px',
  cm: 'cm',
  inch: 'inch',
  mm: 'mm'
};

export const UNIT_OPTIONS: Unit[] = ['px', 'cm', 'inch', 'mm'];

export function unitToPixels(value: number, unit: Unit, dpi: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  switch (unit) {
    case 'px':
      return Math.round(value);
    case 'inch':
      return Math.round(value * dpi);
    case 'cm':
      return Math.round((value / 2.54) * dpi);
    case 'mm':
      return Math.round((value / 25.4) * dpi);
    default:
      return Math.round(value);
  }
}

export function pixelsToUnit(px: number, unit: Unit, dpi: number): number {
  if (!Number.isFinite(px) || px <= 0) return 0;
  switch (unit) {
    case 'px':
      return Math.round(px);
    case 'inch':
      return Number((px / dpi).toFixed(2));
    case 'cm':
      return Number(((px / dpi) * 2.54).toFixed(2));
    case 'mm':
      return Number(((px / dpi) * 25.4).toFixed(1));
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
  { id: 'passport-cm', label: 'Passport 3.5 × 4.5 cm', unit: 'cm', width: 3.5, height: 4.5, dpi: 300 },
  { id: 'passport-mm', label: 'Passport 35 × 45 mm', unit: 'mm', width: 35, height: 45, dpi: 300 },
  { id: 'square-2in', label: '2 × 2 inch', unit: 'inch', width: 2, height: 2, dpi: 300 },
  { id: 'square-600', label: '600 × 600 px', unit: 'px', width: 600, height: 600, dpi: 72 }
];
