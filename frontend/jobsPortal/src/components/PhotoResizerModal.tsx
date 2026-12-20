import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Image as ImageIcon, RotateCcw, Upload, X } from 'lucide-react';
import { LanguageType } from '../types';

interface PhotoResizerModalProps {
  open: boolean;
  lang: LanguageType;
  onClose: () => void;
}

interface ExamPreset {
  id: string;
  labelEn: string;
  labelHi: string;
  subEn: string;
  subHi: string;
  width: number;
  height: number;
  targetMaxKb: number;
  fitMode: 'cover' | 'contain';
  defaultFilePrefix: string;
}

const EXAM_PRESETS: ExamPreset[] = [
  {
    id: 'ssc-photo',
    labelEn: 'Passport Photo (SSC / RRB / Police)',
    labelHi: 'पासपोर्ट फोटो (SSC / रेलवे / पुलिस)',
    subEn: '200×230 px · Under 50 KB',
    subHi: '200×230 px · 50 KB से कम',
    width: 200,
    height: 230,
    targetMaxKb: 45,
    fitMode: 'cover',
    defaultFilePrefix: 'fillupo-photo'
  },
  {
    id: 'upsc-photo',
    labelEn: 'UPSC / State PSC Photo',
    labelHi: 'UPSC / राज्य PSC फोटो',
    subEn: '350×350 px · Under 100 KB',
    subHi: '350×350 px · 100 KB से कम',
    width: 350,
    height: 350,
    targetMaxKb: 95,
    fitMode: 'cover',
    defaultFilePrefix: 'fillupo-upsc-photo'
  },
  {
    id: 'sign',
    labelEn: 'Signature (SSC / IBPS / RRB)',
    labelHi: 'हस्ताक्षर / Signature (SSC / बैंक)',
    subEn: '140×60 px · Under 20 KB',
    subHi: '140×60 px · 20 KB से कम',
    width: 140,
    height: 60,
    targetMaxKb: 18,
    fitMode: 'contain',
    defaultFilePrefix: 'fillupo-signature'
  },
  {
    id: 'thumb-doc',
    labelEn: 'Left Thumb / Small Document',
    labelHi: 'अंगूठे का निशान / छोटा दस्तावेज़',
    subEn: '240×240 px · Under 50 KB',
    subHi: '240×240 px · 50 KB से कम',
    width: 240,
    height: 240,
    targetMaxKb: 48,
    fitMode: 'contain',
    defaultFilePrefix: 'fillupo-thumb'
  },
  {
    id: 'custom',
    labelEn: 'Custom Size (Manual px & KB)',
    labelHi: 'कस्टम साइज़ (अपने हिसाब से)',
    subEn: 'Set exact px & max KB',
    subHi: 'पिक्सल और KB खुद चुनें',
    width: 300,
    height: 300,
    targetMaxKb: 50,
    fitMode: 'contain',
    defaultFilePrefix: 'fillupo-resized'
  }
];

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

export const PhotoResizerModal: React.FC<PhotoResizerModalProps> = ({ open, lang, onClose }) => {
  const [presetId, setPresetId] = useState<string>('ssc-photo');
  const [widthPx, setWidthPx] = useState<number>(200);
  const [heightPx, setHeightPx] = useState<number>(230);
  const [maxKb, setMaxKb] = useState<number>(45);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [addNameDateStrip, setAddNameDateStrip] = useState<boolean>(false);
  const [candidateName, setCandidateName] = useState<string>('');
  const [photoDate, setPhotoDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const [sourceName, setSourceName] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceSizeKb, setSourceSizeKb] = useState<number>(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSizeKb, setOutputSizeKb] = useState<number>(0);
  const [processing, setProcessing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Cleanup object URLs on unmount or replace
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [sourceUrl, outputUrl]);

  const handleSelectPreset = (id: string) => {
    setPresetId(id);
    const p = EXAM_PRESETS.find((item) => item.id === id);
    if (!p) return;
    if (id !== 'custom') {
      setWidthPx(p.width);
      setHeightPx(p.height);
      setMaxKb(p.targetMaxKb);
      setFitMode(p.fitMode);
    }
    if (id === 'sign' || id === 'thumb-doc') {
      setAddNameDateStrip(false);
    }
  };

  const processImage = useCallback(async () => {
    const img = loadedImageRef.current;
    if (!img) return;
    const safeW = Math.min(Math.max(Math.round(widthPx) || 200, 40), 2000);
    const safeH = Math.min(Math.max(Math.round(heightPx) || 230, 30), 2000);
    const targetBytes = Math.min(Math.max(Number(maxKb) || 50, 5), 1000) * 1024;

    setProcessing(true);
    setErrorMsg(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = safeW;
      canvas.height = safeH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setErrorMsg('Browser canvas could not initialize.');
        setProcessing(false);
        return;
      }

      // Clean white canvas background (important for signatures & JPG export)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, safeW, safeH);

      const stripHeight = addNameDateStrip ? Math.max(Math.round(safeH * 0.19), 26) : 0;
      const drawAreaH = Math.max(safeH - stripHeight, 20);

      const imgRatio = img.width / img.height;
      const targetRatio = safeW / drawAreaH;

      if (fitMode === 'cover') {
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (imgRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 3; // slight upper bias to keep head/face centered
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, safeW, drawAreaH);
      } else {
        let dw = safeW;
        let dh = drawAreaH;
        if (imgRatio > targetRatio) {
          dh = safeW / imgRatio;
        } else {
          dw = drawAreaH * imgRatio;
        }
        const dx = (safeW - dw) / 2;
        const dy = (drawAreaH - dh) / 2;
        ctx.drawImage(img, 0, 0, img.width, img.height, dx, dy, dw, dh);
      }

      if (addNameDateStrip) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, safeH - stripHeight, safeW, stripHeight);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, safeH - stripHeight);
        ctx.lineTo(safeW, safeH - stripHeight);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontSize = Math.max(Math.min(Math.round(stripHeight * 0.32), 14), 8);
        ctx.font = `700 ${fontSize}px Arial, sans-serif`;

        const cleanName = (candidateName || 'CANDIDATE NAME').trim().toUpperCase();
        const cleanDate = photoDate ? `DOP: ${photoDate.split('-').reverse().join('-')}` : '';
        if (cleanDate) {
          ctx.fillText(cleanName, safeW / 2, safeH - stripHeight * 0.66, safeW - 8);
          ctx.fillText(cleanDate, safeW / 2, safeH - stripHeight * 0.28, safeW - 8);
        } else {
          ctx.fillText(cleanName, safeW / 2, safeH - stripHeight * 0.5, safeW - 8);
        }
      }

      // Binary search JPEG quality to land cleanly under targetMaxKb
      let low = 0.08;
      let high = 0.96;
      let bestBlob = await canvasToBlob(canvas, 0.9);

      if (bestBlob && bestBlob.size > targetBytes) {
        bestBlob = await canvasToBlob(canvas, low);
        for (let i = 0; i < 8; i++) {
          const mid = (low + high) / 2;
          const trial = await canvasToBlob(canvas, mid);
          if (!trial) break;
          if (trial.size <= targetBytes) {
            bestBlob = trial;
            low = mid;
          } else {
            high = mid;
          }
        }
      }

      if (!bestBlob) {
        setErrorMsg('Could not generate resized JPEG.');
        setProcessing(false);
        return;
      }

      const nextUrl = URL.createObjectURL(bestBlob);
      setOutputUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setOutputSizeKb(Number((bestBlob.size / 1024).toFixed(1)));
    } catch {
      setErrorMsg(
        lang === 'en'
          ? 'Could not process this image. Please upload a valid JPG or PNG file.'
          : 'यह फोटो प्रोसेस नहीं हो सकी। कृपया सही JPG या PNG फ़ाइल चुनें।'
      );
    } finally {
      setProcessing(false);
    }
  }, [widthPx, heightPx, maxKb, fitMode, addNameDateStrip, candidateName, photoDate, lang]);

  useEffect(() => {
    if (loadedImageRef.current) {
      void processImage();
    }
  }, [processImage]);

  const handleFileChange = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(
        lang === 'en'
          ? 'Please select an image file (JPG, JPEG, PNG, or WebP).'
          : 'कृपया सही इमेज फ़ाइल (JPG, JPEG, PNG) चुनें।'
      );
      return;
    }

    setErrorMsg(null);
    setSourceName(file.name);
    setSourceSizeKb(Number((file.size / 1024).toFixed(1)));
    const nextSourceUrl = URL.createObjectURL(file);

    const img = new window.Image();
    img.onload = () => {
      loadedImageRef.current = img;
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextSourceUrl;
      });
      void processImage();
    };
    img.onerror = () => {
      URL.revokeObjectURL(nextSourceUrl);
      setErrorMsg(
        lang === 'en'
          ? 'Unable to read this image. Please try another JPG/PNG.'
          : 'यह फ़ाइल पढ़ी नहीं जा सकी। कृपया दूसरी फोटो चुनें।'
      );
    };
    img.src = nextSourceUrl;
  };

  const handleReset = () => {
    loadedImageRef.current = null;
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setOutputUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSourceName('');
    setSourceSizeKb(0);
    setOutputSizeKb(0);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (!open) return null;

  const activePreset = EXAM_PRESETS.find((p) => p.id === presetId) || EXAM_PRESETS[0];
  const downloadFilename = `${activePreset.defaultFilePrefix}-${widthPx}x${heightPx}.jpg`;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Photo & Signature Resize Tool' : 'फोटो और सिग्नेचर रीसाइज़ टूल'}
    >
      <div
        className="relative w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-[#080f1d]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-600/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {lang === 'en' ? 'Photo & Signature Resize Tool' : 'फोटो व हस्ताक्षर रीसाइज़ टूल'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {lang === 'en'
                  ? '100% Free & Private (Runs inside your browser — no upload to any server)'
                  : 'पूरी तरह सुरक्षित व निःशुल्क (केवल आपके ब्राउज़र में प्रोसेस होता है)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* Step 1: Exam Preset Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              {lang === 'en' ? '1. Choose Govt Exam Size Preset' : '1. परीक्षा के अनुसार साइज़ चुनें'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {EXAM_PRESETS.map((p) => {
                const selected = presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p.id)}
                    className={`text-left px-3 py-2 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-sky-600/15 border-sky-500 text-sky-700 dark:text-sky-300'
                        : 'bg-slate-50 dark:bg-[#080f1d] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-500/60'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">
                      {lang === 'en' ? p.labelEn : p.labelHi}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                      {lang === 'en' ? p.subEn : p.subHi}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Upload Box OR Live Controls */}
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
            {!sourceUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 px-4 rounded-2xl border-2 border-dashed border-sky-400/60 dark:border-sky-500/40 bg-sky-50/40 dark:bg-sky-950/20 hover:bg-sky-50 dark:hover:bg-sky-950/35 flex flex-col items-center justify-center gap-2 transition-colors"
              >
                <Upload className="w-7 h-7 text-sky-600 dark:text-sky-400" />
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'en'
                    ? 'Click to Select Photo or Signature (JPG / PNG)'
                    : 'फोटो या हस्ताक्षर चुनने के लिए क्लिक करें (JPG / PNG)'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'en'
                    ? `Selected output: ${widthPx}×${heightPx} px under ${maxKb} KB`
                    : `तैयार साइज़: ${widthPx}×${heightPx} px · ${maxKb} KB से कम`}
                </span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 text-xs">
                <div className="truncate text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">{sourceName}</span>{' '}
                  <span className="text-slate-500 font-mono-num">({sourceSizeKb} KB)</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[11px]"
                  >
                    {lang === 'en' ? 'Change Photo' : 'बदलें'}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    title="Reset"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Dimensions, Target KB & Name/Date Strip Options */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'en' ? 'Width (px)' : 'चौड़ाई (px)'}
              </label>
              <input
                type="number"
                min={40}
                max={2000}
                value={widthPx}
                onChange={(e) => {
                  setPresetId('custom');
                  setWidthPx(Number(e.target.value));
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-700 text-xs font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'en' ? 'Height (px)' : 'ऊंचाई (px)'}
              </label>
              <input
                type="number"
                min={30}
                max={2000}
                value={heightPx}
                onChange={(e) => {
                  setPresetId('custom');
                  setHeightPx(Number(e.target.value));
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-700 text-xs font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'en' ? 'Max Size (KB)' : 'अधिकतम KB'}
              </label>
              <input
                type="number"
                min={5}
                max={1000}
                value={maxKb}
                onChange={(e) => setMaxKb(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-700 text-xs font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'en' ? 'Crop / Fit Mode' : 'फिट मोड'}
              </label>
              <select
                value={fitMode}
                onChange={(e) => setFitMode(e.target.value as 'cover' | 'contain')}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="cover">{lang === 'en' ? 'Fill Frame (Photo)' : 'पूरा भरें (फोटो)'}</option>
                <option value="contain">{lang === 'en' ? 'Full Inside (Sign)' : 'पूरा दिखाएं (साइन)'}</option>
              </select>
            </div>
          </div>

          {/* Optional Name + Photo Date Strip (requested by SSC / Police / Railway forms) */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 space-y-2.5">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={addNameDateStrip}
                onChange={(e) => setAddNameDateStrip(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>
                {lang === 'en'
                  ? 'Print Name & Photo Date (DOP) strip at bottom'
                  : 'फोटो के नीचे नाम और फोटो की तारीख लिखें'}
              </span>
            </label>
            {addNameDateStrip && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <input
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder={lang === 'en' ? 'Candidate Full Name' : 'आवेदक का पूरा नाम'}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-700 text-xs font-mono-num text-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}

          {/* Output Preview */}
          {outputUrl && (
            <div className="p-4 rounded-2xl bg-emerald-500/8 border border-emerald-500/30 flex flex-col sm:flex-row items-center gap-4">
              <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-sm shrink-0">
                <img
                  src={outputUrl}
                  alt="Resized preview"
                  className="max-h-36 max-w-[180px] object-contain"
                />
              </div>
              <div className="flex-1 text-center sm:text-left space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {processing
                      ? lang === 'en'
                        ? 'Optimizing size...'
                        : 'साइज़ तैयार हो रहा है...'
                      : lang === 'en'
                      ? 'Ready for Official Form Upload!'
                      : 'सरकारी फॉर्म अपलोड के लिए तैयार!'}
                  </span>
                </div>
                <p className="text-xs font-mono-num text-slate-700 dark:text-slate-200">
                  {widthPx} × {heightPx} px · <strong>{outputSizeKb} KB</strong> (JPG)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'en'
                    ? 'Clean JPEG compressed automatically under your target limit.'
                    : 'तय सीमा के अंदर साफ़ JPEG फ़ाइल अपने आप बन गई है।'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1526] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400"
          >
            {lang === 'en' ? 'Close' : 'बंद करें'}
          </button>
          {outputUrl ? (
            <a
              href={outputUrl}
              download={downloadFilename}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>
                {lang === 'en' ? `Download JPG (${outputSizeKb} KB)` : `डाउनलोड करें (${outputSizeKb} KB)`}
              </span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>{lang === 'en' ? 'Upload Photo / Sign' : 'फोटो / साइन चुनें'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
