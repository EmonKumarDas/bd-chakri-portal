"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Download,
  Eraser,
  Eye,
  Pipette,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { toBnDigits } from "../lib/api";

type SizePreset = "teletalk_photo" | "teletalk_sig" | "passport" | "original" | "custom";
type ExportFormat = "image/jpeg" | "image/png" | "image/webp";

interface BgPreset {
  id: string;
  label: string;
  value: string; // "transparent" or hex
  swatch: string;
}

const BG_PRESETS: BgPreset[] = [
  { id: "transparent", label: "স্বচ্ছ (PNG)", value: "transparent", swatch: "" },
  { id: "white", label: "সাদা", value: "#ffffff", swatch: "#ffffff" },
  { id: "lightblue", label: "হালকা নীল", value: "#dbeafe", swatch: "#dbeafe" },
  { id: "skyblue", label: "আকাশী", value: "#38bdf8", swatch: "#38bdf8" },
  { id: "royalblue", label: "নীল", value: "#1d4ed8", swatch: "#1d4ed8" },
  { id: "navy", label: "গাঢ় নীল", value: "#1e3a8a", swatch: "#1e3a8a" },
  { id: "gray", label: "ধূসর", value: "#e2e8f0", swatch: "#e2e8f0" },
  { id: "red", label: "লাল", value: "#dc2626", swatch: "#dc2626" },
  { id: "green", label: "সবুজ", value: "#059669", swatch: "#059669" },
];

const SIZE_PRESETS: { id: SizePreset; label: string; sub: string }[] = [
  { id: "teletalk_photo", label: "টেলিটক ছবি", sub: "300×300 px" },
  { id: "teletalk_sig", label: "টেলিটক স্বাক্ষর", sub: "300×80 px" },
  { id: "passport", label: "পাসপোর্ট HD", sub: "600×600 px" },
  { id: "original", label: "অরিজিনাল", sub: "মূল সাইজ" },
  { id: "custom", label: "কাস্টম", sub: "নিজের মাপ" },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [255, 255, 255];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
  );
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Weighted perceptual RGB distance
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
}

function detectBorderColor(data: Uint8ClampedArray, w: number, h: number): [number, number, number] {
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  const sample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 20) return;
    rSum += data[idx];
    gSum += data[idx + 1];
    bSum += data[idx + 2];
    count++;
  };

  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));
  for (let x = 0; x < w; x += stepX) {
    sample(x, 0);
    sample(x, 1);
  }
  for (let y = 0; y < Math.floor(h * 0.65); y += stepY) {
    sample(0, y);
    sample(w - 1, y);
  }

  if (count === 0) return [255, 255, 255];
  return [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)];
}

/**
 * Computes alpha cutout from source ImageData using either:
 * - Edge-connected flood fill (default: protects white clothes/eyes!)
 * - Global color match (removes trapped background pockets)
 */
function buildCutoutCanvas(
  img: HTMLImageElement,
  enabled: boolean,
  targetRgb: [number, number, number],
  tolerance: number,
  feather: number,
  floodMode: boolean
): HTMLCanvasElement {
  const maxWorkDim = 1200;
  const scale = Math.min(1, maxWorkDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const ctx = work.getContext("2d", { willReadFrequently: true });
  if (!ctx) return work;

  ctx.drawImage(img, 0, 0, w, h);
  if (!enabled) return work;

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const [tr, tg, tb] = targetRgb;
  const featherWidth = Math.max(6, feather * 14);
  const hardLimit = tolerance;
  const softLimit = tolerance + featherWidth;

  if (floodMode) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const trySeed = (x: number, y: number) => {
      const p = y * w + x;
      if (visited[p]) return;
      const i = p * 4;
      const d = colorDist(data[i], data[i + 1], data[i + 2], tr, tg, tb);
      if (d <= softLimit) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      trySeed(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;
      const i = p * 4;
      const d = colorDist(data[i], data[i + 1], data[i + 2], tr, tg, tb);

      if (d <= hardLimit) {
        data[i + 3] = 0;
      } else {
        const ratio = (d - hardLimit) / featherWidth;
        data[i + 3] = Math.round(data[i + 3] * Math.max(0, Math.min(1, ratio)));
      }

      // Only flood further through strongly matching pixels so hair edges don't leak
      if (d <= hardLimit + featherWidth * 0.45) {
        if (x > 0 && !visited[p - 1]) {
          const ni = (p - 1) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], tr, tg, tb) <= softLimit) {
            visited[p - 1] = 1;
            queue[tail++] = p - 1;
          }
        }
        if (x < w - 1 && !visited[p + 1]) {
          const ni = (p + 1) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], tr, tg, tb) <= softLimit) {
            visited[p + 1] = 1;
            queue[tail++] = p + 1;
          }
        }
        if (y > 0 && !visited[p - w]) {
          const ni = (p - w) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], tr, tg, tb) <= softLimit) {
            visited[p - w] = 1;
            queue[tail++] = p - w;
          }
        }
        if (y < h - 1 && !visited[p + w]) {
          const ni = (p + w) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], tr, tg, tb) <= softLimit) {
            visited[p + w] = 1;
            queue[tail++] = p + w;
          }
        }
      }
    }
  } else {
    for (let p = 0; p < w * h; p++) {
      const i = p * 4;
      const d = colorDist(data[i], data[i + 1], data[i + 2], tr, tg, tb);
      if (d <= hardLimit) {
        data[i + 3] = 0;
      } else if (d < softLimit) {
        const ratio = (d - hardLimit) / featherWidth;
        data[i + 3] = Math.round(data[i + 3] * Math.max(0, Math.min(1, ratio)));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return work;
}

export function PhotoBgStudio() {
  const [sourceImgSrc, setSourceImgSrc] = useState<string | null>(null);
  const [sourceMeta, setSourceMeta] = useState<{ w: number; h: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // BG Removal state
  const [removeBg, setRemoveBg] = useState(true);
  const [floodMode, setFloodMode] = useState(true);
  const [targetBgHex, setTargetBgHex] = useState("#ffffff");
  const [tolerance, setTolerance] = useState(32);
  const [feather, setFeather] = useState(2);
  const [pickingColor, setPickingColor] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  // Replacement BG color
  const [newBgColor, setNewBgColor] = useState<string>("#dbeafe");

  // Size & framing state
  const [sizePreset, setSizePreset] = useState<SizePreset>("teletalk_photo");
  const [customW, setCustomW] = useState(600);
  const [customH, setCustomH] = useState(600);
  const [cropStyle, setCropStyle] = useState<"cover" | "contain">("cover");
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(12);
  const [zoom, setZoom] = useState(100);

  // Export format & quality
  const [format, setFormat] = useState<ExportFormat>("image/jpeg");
  const [quality, setQuality] = useState(92);

  // Output preview state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [outputDims, setOutputDims] = useState<{ w: number; h: number }>({ w: 300, h: 300 });
  const [outputKb, setOutputKb] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new window.Image();
      img.onload = () => {
        imgRef.current = img;
        setSourceMeta({ w: img.width, h: img.height });

        // Auto-detect background color from image borders
        const temp = document.createElement("canvas");
        const s = Math.min(1, 200 / Math.max(img.width, img.height));
        temp.width = Math.max(1, Math.round(img.width * s));
        temp.height = Math.max(1, Math.round(img.height * s));
        const tctx = temp.getContext("2d");
        if (tctx) {
          tctx.drawImage(img, 0, 0, temp.width, temp.height);
          const id = tctx.getImageData(0, 0, temp.width, temp.height);
          const [r, g, b] = detectBorderColor(id.data, temp.width, temp.height);
          setTargetBgHex(rgbToHex(r, g, b));
        }

        setSourceImgSrc(dataUrl);
        setShowOriginal(false);
        setPickingColor(false);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Determine actual export dimensions
  const getTargetDims = useCallback(() => {
    const srcW = sourceMeta?.w || 600;
    const srcH = sourceMeta?.h || 600;
    switch (sizePreset) {
      case "teletalk_photo":
        return { w: 300, h: 300 };
      case "teletalk_sig":
        return { w: 300, h: 80 };
      case "passport":
        return { w: 600, h: 600 };
      case "original":
        return { w: srcW, h: srcH };
      case "custom":
        return {
          w: Math.max(50, Math.min(4000, customW || 600)),
          h: Math.max(50, Math.min(4000, customH || 600)),
        };
    }
  }, [sizePreset, customW, customH, sourceMeta]);

  // If user picks transparent BG, auto-switch to PNG (JPG cannot store alpha)
  const handleSelectNewBg = (value: string) => {
    setNewBgColor(value);
    if (value === "transparent" && format === "image/jpeg") {
      setFormat("image/png");
    }
  };

  // Render final composited image whenever settings change
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !sourceImgSrc) return;

    const timer = window.setTimeout(() => {
      const { w: targetW, h: targetH } = getTargetDims();
      const cutout = buildCutoutCanvas(
        img,
        removeBg && !showOriginal,
        hexToRgb(targetBgHex),
        tolerance,
        feather,
        floodMode
      );

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isTransparent = newBgColor === "transparent" && format !== "image/jpeg";
      if (!isTransparent) {
        ctx.fillStyle = newBgColor === "transparent" ? "#ffffff" : newBgColor;
        ctx.fillRect(0, 0, targetW, targetH);
      }

      const baseScale =
        sizePreset === "original"
          ? Math.min(targetW / cutout.width, targetH / cutout.height)
          : cropStyle === "contain"
          ? Math.min(targetW / cutout.width, targetH / cutout.height)
          : Math.max(targetW / cutout.width, targetH / cutout.height);

      const drawScale = baseScale * (zoom / 100);
      const drawW = cutout.width * drawScale;
      const drawH = cutout.height * drawScale;

      const offsetX =
        drawW > targetW ? (targetW - drawW) * (posX / 100) : (targetW - drawW) / 2;
      const offsetY =
        drawH > targetH ? (targetH - drawH) * (posY / 100) : (targetH - drawH) / 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(cutout, offsetX, offsetY, drawW, drawH);

      const q = format === "image/png" ? undefined : quality / 100;
      const dataUrl = canvas.toDataURL(format, q);
      const kb = Math.max(1, Math.round(((dataUrl.length - dataUrl.indexOf(",") - 1) * 3) / 4 / 1024));

      setOutputDims({ w: targetW, h: targetH });
      setOutputKb(kb);
      setPreviewUrl(dataUrl);
    }, 30);

    return () => window.clearTimeout(timer);
  }, [
    sourceImgSrc,
    removeBg,
    showOriginal,
    floodMode,
    targetBgHex,
    tolerance,
    feather,
    newBgColor,
    sizePreset,
    getTargetDims,
    cropStyle,
    posX,
    posY,
    zoom,
    format,
    quality,
  ]);

  // Eyedropper click on original preview
  const handlePickPixel = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!pickingColor || !imgRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    const temp = document.createElement("canvas");
    temp.width = imgRef.current.width;
    temp.height = imgRef.current.height;
    const ctx = temp.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(imgRef.current, 0, 0);
    const px = ctx.getImageData(
      Math.floor(relX * (temp.width - 1)),
      Math.floor(relY * (temp.height - 1)),
      1,
      1
    ).data;
    setTargetBgHex(rgbToHex(px[0], px[1], px[2]));
    setPickingColor(false);
    setShowOriginal(false);
    setRemoveBg(true);
  };

  const applyTeletalkAutoFit = () => {
    const maxKb = sizePreset === "teletalk_sig" ? 58 : 96;
    if (!imgRef.current) return;
    setFormat("image/jpeg");
    if (newBgColor === "transparent") setNewBgColor("#ffffff");
    const { w: targetW, h: targetH } = getTargetDims();
    const cutout = buildCutoutCanvas(
      imgRef.current,
      removeBg,
      hexToRgb(targetBgHex),
      tolerance,
      feather,
      floodMode
    );
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = newBgColor === "transparent" ? "#ffffff" : newBgColor;
    ctx.fillRect(0, 0, targetW, targetH);
    const baseScale =
      cropStyle === "contain"
        ? Math.min(targetW / cutout.width, targetH / cutout.height)
        : Math.max(targetW / cutout.width, targetH / cutout.height);
    const drawW = cutout.width * baseScale * (zoom / 100);
    const drawH = cutout.height * baseScale * (zoom / 100);
    ctx.drawImage(
      cutout,
      drawW > targetW ? (targetW - drawW) * (posX / 100) : (targetW - drawW) / 2,
      drawH > targetH ? (targetH - drawH) * (posY / 100) : (targetH - drawH) / 2,
      drawW,
      drawH
    );

    let bestQ = 95;
    while (bestQ >= 25) {
      const url = canvas.toDataURL("image/jpeg", bestQ / 100);
      const kb = Math.round(((url.length - url.indexOf(",") - 1) * 3) / 4 / 1024);
      if (kb <= maxKb) break;
      bestQ -= 5;
    }
    setQuality(bestQ);
  };

  const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
  const fileName = `bdgovtchakri-${sizePreset}-${outputDims.w}x${outputDims.h}.${ext}`;
  const isOverTeletalkLimit =
    (sizePreset === "teletalk_photo" && outputKb > 100) ||
    (sizePreset === "teletalk_sig" && outputKb > 60);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#0f172a]">
            <Sparkles className="h-5 w-5 text-[#1e73be]" aria-hidden="true" />
            ফটো ব্যাকগ্রাউন্ড রিমুভার, BG চেঞ্জ ও রিসাইজার
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            এক ক্লিকে ছবির ব্যাকগ্রাউন্ড রিমুভ ও পরিবর্তন করুন — টেলিটক (300×300 / 300×80), পাসপোর্ট বা যেকোনো কোয়ালিটিতে (JPG/PNG/WebP) ডাউনলোড করুন।
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
          ১০০% ব্রাউজারে নিরাপদ (সার্ভারে আপলোড হয় না)
        </span>
      </div>

      {/* Upload Box */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#93c5fd] bg-[#f8fbff] p-6 text-center transition-colors hover:border-[#1e73be] hover:bg-[#eff6ff]"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1e73be] text-white shadow-sm">
          <Upload className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="mt-3 text-sm font-bold text-[#0f172a]">
          {sourceImgSrc ? "অন্য ছবি নির্বাচন করতে ক্লিক করুন" : "ছবি আপলোড করুন (JPG, PNG, WebP)"}
        </div>
        <p className="mt-1 text-xs text-[#64748b]">
          পাসপোর্ট ছবি, মোবাইল সেলফি বা সাদা কাগজের স্বাক্ষর — যেকোনো ছবি সিলেক্ট করুন
        </p>
      </div>

      {sourceImgSrc && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Live Preview + Download */}
          <div className="space-y-4 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5">
                <span className="text-xs font-bold text-[#334155]">
                  {pickingColor
                    ? "ছবির ব্যাকগ্রাউন্ডের উপর ক্লিক করুন"
                    : showOriginal
                    ? "মূল ছবি (Before)"
                    : "লাইভ প্রিভিউ (After)"}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowOriginal((v) => !v);
                      setPickingColor(false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      showOriginal
                        ? "bg-[#1e73be] text-white"
                        : "bg-white text-[#334155] border border-[#cbd5e1] hover:border-[#1e73be]"
                    }`}
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    {showOriginal ? "রেজাল্ট দেখুন" : "মূল ছবি"}
                  </button>
                </div>
              </div>

              <div className="bg-checkerboard flex min-h-[280px] items-center justify-center p-4">
                {pickingColor ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={sourceImgSrc}
                    alt="Pick background color"
                    onClick={handlePickPixel}
                    className="max-h-[340px] max-w-full cursor-crosshair rounded-lg shadow-md ring-2 ring-[#1e73be]"
                  />
                ) : (
                  previewUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={previewUrl}
                      alt="Processed preview"
                      className="max-h-[340px] max-w-full rounded-lg border border-[#cbd5e1] shadow-md"
                    />
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
                <div className="text-xs font-bold text-[#334155]">
                  <span>
                    {toBnDigits(outputDims.w)} × {toBnDigits(outputDims.h)} px
                  </span>
                  <span className="mx-1.5 text-[#94a3b8]">·</span>
                  <span className={isOverTeletalkLimit ? "text-amber-600" : "text-emerald-700"}>
                    ~{outputKb >= 1024 ? `${toBnDigits((outputKb / 1024).toFixed(2))} MB` : `${toBnDigits(outputKb)} KB`}
                  </span>
                  <span className="mx-1.5 text-[#94a3b8]">·</span>
                  <span className="uppercase">{ext}</span>
                </div>

                {previewUrl && (
                  <a
                    href={previewUrl}
                    download={fileName}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    ডাউনলোড ({ext.toUpperCase()})
                  </a>
                )}
              </div>
            </div>

            {isOverTeletalkLimit && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <span>টেলিটকের নির্ধারিত KB সীমার চেয়ে সাইজ বড় হয়েছে।</span>
                <button
                  type="button"
                  onClick={applyTeletalkAutoFit}
                  className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1.5 font-bold text-white hover:bg-amber-700"
                >
                  অটো ফিট করুন
                </button>
              </div>
            )}
          </div>

          {/* RIGHT: Controls */}
          <div className="space-y-5 lg:col-span-7">
            {/* 1. Background Removal Controls */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0f172a]">
                  <Eraser className="h-4 w-4 text-[#1e73be]" aria-hidden="true" />
                  ১. ব্যাকগ্রাউন্ড রিমুভ
                </h3>
                <button
                  type="button"
                  onClick={() => setRemoveBg((v) => !v)}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                    removeBg
                      ? "bg-[#1e73be] text-white"
                      : "border border-[#cbd5e1] bg-white text-[#475569]"
                  }`}
                >
                  {removeBg ? "✓ চালু আছে" : "বন্ধ আছে"}
                </button>
              </div>

              {removeBg && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPickingColor((v) => !v);
                        setShowOriginal(false);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                        pickingColor
                          ? "border-[#1e73be] bg-[#1e73be] text-white"
                          : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#1e73be]"
                      }`}
                    >
                      <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
                      {pickingColor ? "ছবিতে ক্লিক করুন..." : "কালার পিক করুন"}
                    </button>

                    <span
                      className="inline-flex h-6 w-6 rounded-md border border-[#94a3b8] shadow-inner"
                      style={{ backgroundColor: targetBgHex }}
                      title={`Detected BG: ${targetBgHex}`}
                    />

                    <button
                      type="button"
                      onClick={() => setFloodMode(true)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        floodMode
                          ? "bg-emerald-600 text-white"
                          : "border border-[#cbd5e1] bg-white text-[#475569]"
                      }`}
                    >
                      স্মার্ট এজ (জামা নিরাপদ)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFloodMode(false)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        !floodMode
                          ? "bg-emerald-600 text-white"
                          : "border border-[#cbd5e1] bg-white text-[#475569]"
                      }`}
                    >
                      গ্লোবাল ক্লিন
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 flex justify-between text-xs font-bold text-[#475569]">
                        <span>রিমুভ সেনসিটিভিটি</span>
                        <span>{toBnDigits(tolerance)}</span>
                      </span>
                      <input
                        type="range"
                        min={5}
                        max={120}
                        value={tolerance}
                        onChange={(e) => setTolerance(Number(e.target.value))}
                        className="w-full accent-[#1e73be]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 flex justify-between text-xs font-bold text-[#475569]">
                        <span>এজ সফটনেস (Feather)</span>
                        <span>{toBnDigits(feather)}</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={5}
                        step={0.5}
                        value={feather}
                        onChange={(e) => setFeather(Number(e.target.value))}
                        className="w-full accent-[#1e73be]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* 2. One-Click Background Color Change */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#0f172a]">
                ২. এক ক্লিকে নতুন ব্যাকগ্রাউন্ড কালার
              </h3>
              <div className="flex flex-wrap gap-2">
                {BG_PRESETS.map((preset) => {
                  const active = newBgColor === preset.value;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectNewBg(preset.value)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? "border-[#1e73be] bg-[#eff6ff] text-[#155a96] ring-2 ring-[#1e73be]/20"
                          : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#94a3b8]"
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full border border-[#94a3b8] ${
                          preset.value === "transparent" ? "bg-checkerboard" : ""
                        }`}
                        style={
                          preset.value === "transparent"
                            ? undefined
                            : { backgroundColor: preset.swatch }
                        }
                      />
                      {preset.label}
                    </button>
                  );
                })}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-bold text-[#334155] hover:border-[#1e73be]">
                  <input
                    type="color"
                    value={newBgColor === "transparent" ? "#ffffff" : newBgColor}
                    onChange={(e) => handleSelectNewBg(e.target.value)}
                    className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  কাস্টম
                </label>
              </div>
            </div>

            {/* 3. Size & Quality Export */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0f172a]">
                  ৩. সাইজ, ফরম্যাট ও কোয়ালিটি
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setPosX(50);
                    setPosY(sizePreset === "teletalk_sig" ? 50 : 12);
                    setZoom(100);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#475569] hover:text-[#1e73be]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  রিসেট
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {SIZE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSizePreset(p.id);
                      if (p.id === "teletalk_sig") {
                        setCropStyle("contain");
                        setPosY(50);
                      } else if (p.id === "teletalk_photo" || p.id === "passport") {
                        setCropStyle("cover");
                        setPosY(12);
                      }
                    }}
                    className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                      sizePreset === p.id
                        ? "border-[#1e73be] bg-[#1e73be] text-white"
                        : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#1e73be]"
                    }`}
                  >
                    <div className="text-[11px] font-bold">{p.label}</div>
                    <div
                      className={`text-[10px] ${
                        sizePreset === p.id ? "text-blue-100" : "text-[#64748b]"
                      }`}
                    >
                      {p.sub}
                    </div>
                  </button>
                ))}
              </div>

              {sizePreset === "custom" && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-[#475569]">প্রস্থ (Width px)</span>
                    <input
                      type="number"
                      min={50}
                      max={4000}
                      value={customW}
                      onChange={(e) => setCustomW(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-sm font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-[#475569]">উচ্চতা (Height px)</span>
                    <input
                      type="number"
                      min={50}
                      max={4000}
                      value={customH}
                      onChange={(e) => setCustomH(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-sm font-bold"
                    />
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-xs font-bold text-[#475569]">ফরম্যাট</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "image/jpeg", label: "JPG" },
                        { id: "image/png", label: "PNG" },
                        { id: "image/webp", label: "WebP" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFormat(f.id)}
                        className={`rounded-lg border py-1.5 text-xs font-bold ${
                          format === f.id
                            ? "border-[#1e73be] bg-[#1e73be] text-white"
                            : "border-[#cbd5e1] bg-white text-[#334155]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 flex justify-between text-xs font-bold text-[#475569]">
                    <span>কোয়ালিটি</span>
                    <span>
                      {format === "image/png" ? "Lossless (১০০%)" : `${toBnDigits(quality)}%`}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    disabled={format === "image/png"}
                    value={format === "image/png" ? 100 : quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="mt-2 w-full accent-[#1e73be] disabled:opacity-40"
                  />
                </div>
              </div>

              {/* Framing Sliders */}
              {sizePreset !== "original" && (
                <div className="border-t border-[#e2e8f0] pt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#475569]">ক্রপ স্টাইল:</span>
                    <button
                      type="button"
                      onClick={() => setCropStyle("cover")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        cropStyle === "cover"
                          ? "bg-[#0f172a] text-white"
                          : "bg-white border border-[#cbd5e1] text-[#475569]"
                      }`}
                    >
                      ফিল (মাথা নিরাপদ)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropStyle("contain")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        cropStyle === "contain"
                          ? "bg-[#0f172a] text-white"
                          : "bg-white border border-[#cbd5e1] text-[#475569]"
                      }`}
                    >
                      পুরো ছবি ফিট
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[11px] font-bold text-[#475569]">
                        <span>উপর–নিচ</span>
                        <span>{toBnDigits(posY)}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={posY}
                        onChange={(e) => setPosY(Number(e.target.value))}
                        className="w-full accent-[#1e73be]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[11px] font-bold text-[#475569]">
                        <span>বাম–ডান</span>
                        <span>{toBnDigits(posX)}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={posX}
                        onChange={(e) => setPosX(Number(e.target.value))}
                        className="w-full accent-[#1e73be]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[11px] font-bold text-[#475569]">
                        <span>জুম</span>
                        <span>{toBnDigits(zoom)}%</span>
                      </span>
                      <input
                        type="range"
                        min={100}
                        max={250}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-full accent-[#1e73be]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
