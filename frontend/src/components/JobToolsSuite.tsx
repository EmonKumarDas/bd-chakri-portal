"use client";

import { useEffect, useRef, useState } from "react";
import {
  Calculator,
  Check,
  Copy,
  Download,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  MessageSquare,
  Wallet,
} from "lucide-react";
import { toBnDigits } from "../lib/api";

type ToolTab = "age" | "photo" | "salary" | "sms" | "gpa" | "taka";

const PAY_GRADES: { grade: number; basic: number; title: string }[] = [
  { grade: 1, basic: 78000, title: "গ্রেড ১ (সচিব / সমমান)" },
  { grade: 2, basic: 66000, title: "গ্রেড ২ (অতিরিক্ত সচিব)" },
  { grade: 3, basic: 56500, title: "গ্রেড ৩ (যুগ্ম সচিব)" },
  { grade: 4, basic: 50000, title: "গ্রেড ৪ (উপসচিব)" },
  { grade: 5, basic: 43000, title: "গ্রেড ৫" },
  { grade: 6, basic: 35500, title: "গ্রেড ৬" },
  { grade: 7, basic: 29000, title: "গ্রেড ৭" },
  { grade: 8, basic: 23000, title: "গ্রেড ৮" },
  { grade: 9, basic: 22000, title: "গ্রেড ৯ (বিসিএস / ১ম শ্রেণি)" },
  { grade: 10, basic: 16000, title: "গ্রেড ১০ (২য় শ্রেণি / উপ-সহকারী)" },
  { grade: 11, basic: 12500, title: "গ্রেড ১১" },
  { grade: 12, basic: 11300, title: "গ্রেড ১২" },
  { grade: 13, basic: 11000, title: "গ্রেড ১৩ (প্রাথমিক সহকারী শিক্ষক)" },
  { grade: 14, basic: 10200, title: "গ্রেড ১৪ (কম্পিউটার অপারেটর)" },
  { grade: 15, basic: 9700, title: "গ্রেড ১৫" },
  { grade: 16, basic: 9300, title: "গ্রেড ১৬ (অফিস সহকারী)" },
  { grade: 17, basic: 9000, title: "গ্রেড ১৭" },
  { grade: 18, basic: 8800, title: "গ্রেড ১৮" },
  { grade: 19, basic: 8500, title: "গ্রেড ১৯" },
  { grade: 20, basic: 8250, title: "গ্রেড ২০ (অফিস সহায়ক)" },
];

function numberToEnglishWords(n: number): string {
  if (n === 0) return "Zero Taka Only";
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  const twoDigits = (num: number): string => {
    if (num < 20) return ones[num];
    return `${tens[Math.floor(num / 10)]}${num % 10 ? " " + ones[num % 10] : ""}`;
  };

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return `${parts.join(" ")} Taka Only`;
}

export function JobToolsSuite({ initialTab = "age" }: { initialTab?: ToolTab }) {
  const [tab, setTab] = useState<ToolTab>(initialTab);

  // 1. Age Calculator state
  const [dob, setDob] = useState("1999-05-15");
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));

  // 2. Photo / Signature Resizer state
  const [resizeMode, setResizeMode] = useState<"photo" | "signature">("photo");
  const [cropStyle, setCropStyle] = useState<"cover" | "contain">("cover");
  const [posY, setPosY] = useState<number>(12); // Top-biased default so head is never cut off
  const [posX, setPosX] = useState<number>(50);
  const [zoom, setZoom] = useState<number>(100);
  const [sourceImgSrc, setSourceImgSrc] = useState<string | null>(null);
  const [resizedDataUrl, setResizedDataUrl] = useState<string | null>(null);
  const [resizedKb, setResizedKb] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 3. Salary Calculator state
  const [grade, setGrade] = useState<number>(13);
  const [area, setArea] = useState<"dhaka" | "city" | "other">("dhaka");

  // 4. Teletalk SMS Generator state
  const [smsKeyword, setSmsKeyword] = useState("BPDB");
  const [smsUserId, setSmsUserId] = useState("ABCDEF");
  const [smsPin, setSmsPin] = useState("12345678");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 5. GPA Calculator state
  const [gpaRows, setGpaRows] = useState<string[]>(["5.0", "5.0", "4.5", "5.0", "4.0"]);

  // 6. Taka in Words state
  const [takaInput, setTakaInput] = useState<string>("25500");

  // --- Age calculation ---
  const computeAge = () => {
    const start = new Date(dob);
    const end = new Date(asOf);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return null;
    }
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const eligibleGeneral = years >= 18 && (years < 32 || (years === 32 && months === 0 && days === 0));
    return { years, months, days, eligibleGeneral };
  };
  const ageResult = computeAge();

  // --- Photo Resizer handler ---
  const handleImageFileSelect = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSourceImgSrc(String(reader.result));
      setPosY(resizeMode === "photo" ? 12 : 50);
      setPosX(50);
      setZoom(100);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!sourceImgSrc) return;
    const img = new window.Image();
    img.onload = () => {
      const targetW = 300;
      const targetH = resizeMode === "photo" ? 300 : 80;
      const maxKb = resizeMode === "photo" ? 100 : 60;
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);

      const baseScale =
        cropStyle === "contain"
          ? Math.min(targetW / img.width, targetH / img.height)
          : Math.max(targetW / img.width, targetH / img.height);
      const scale = baseScale * (zoom / 100);
      const drawW = img.width * scale;
      const drawH = img.height * scale;

      // Position relative to available overflow (or centered when smaller than canvas)
      const offsetX =
        drawW > targetW
          ? (targetW - drawW) * (posX / 100)
          : (targetW - drawW) / 2;
      const offsetY =
        drawH > targetH
          ? (targetH - drawH) * (posY / 100)
          : (targetH - drawH) / 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Auto-tune JPEG quality to guarantee Teletalk size limit (<100KB photo, <60KB signature)
      let quality = 0.9;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      let kb = Math.max(1, Math.round(((dataUrl.length * 3) / 4) / 1024));
      while (kb > maxKb && quality > 0.35) {
        quality = Math.max(0.35, Number((quality - 0.08).toFixed(2)));
        dataUrl = canvas.toDataURL("image/jpeg", quality);
        kb = Math.max(1, Math.round(((dataUrl.length * 3) / 4) / 1024));
      }

      setResizedDataUrl(dataUrl);
      setResizedKb(kb);
    };
    img.src = sourceImgSrc;
  }, [sourceImgSrc, resizeMode, cropStyle, posX, posY, zoom]);

  // --- Salary calculation ---
  const selectedGrade = PAY_GRADES.find((g) => g.grade === grade) ?? PAY_GRADES[12];
  const houseRentRate =
    area === "dhaka"
      ? selectedGrade.basic <= 16000
        ? 0.55
        : 0.5
      : area === "city"
      ? 0.45
      : 0.4;
  const houseRent = Math.round(selectedGrade.basic * houseRentRate);
  const medical = 1500;
  const tiffin = selectedGrade.grade >= 11 ? 200 : 0;
  const grossSalary = selectedGrade.basic + houseRent + medical + tiffin;

  // --- SMS Copy ---
  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  };

  // --- GPA calculation ---
  const validGpas = gpaRows
    .map((v) => parseFloat(v))
    .filter((v) => !Number.isNaN(v) && v >= 0 && v <= 5);
  const avgGpa =
    validGpas.length > 0
      ? (validGpas.reduce((a, b) => a + b, 0) / validGpas.length).toFixed(2)
      : "0.00";

  // --- Taka ---
  const parsedTaka = Math.min(
    999999999,
    Math.max(0, parseInt(takaInput.replace(/[^\d]/g, "") || "0", 10))
  );

  const tabs: { id: ToolTab; label: string; icon: typeof Calculator }[] = [
    { id: "age", label: "বয়স ক্যালকুলেটর", icon: Calculator },
    { id: "photo", label: "ছবি ও স্বাক্ষর", icon: ImageIcon },
    { id: "salary", label: "বেতন হিসাব", icon: Wallet },
    { id: "sms", label: "টেলিটক SMS", icon: MessageSquare },
    { id: "gpa", label: "GPA ক্যালকুলেটর", icon: GraduationCap },
    { id: "taka", label: "টাকা কথায় লেখা", icon: FileText },
  ];

  return (
    <div className="space-y-6">
      {/* Tool Selector Tabs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center text-xs font-bold transition-all ${
                active
                  ? "border-[#1e73be] bg-[#1e73be] text-white shadow-sm"
                  : "border-[#e2e8f0] bg-white text-[#334155] hover:border-[#93c5fd] hover:text-[#1e73be]"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Active Tool Panel */}
      <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* 1. AGE CALCULATOR */}
        {tab === "age" && (
          <div className="max-w-xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0f172a]">
                বয়স ক্যালকুলেটর (চাকরির বয়সসীমা যাচাই)
              </h2>
              <p className="text-sm text-[#64748b]">
                জন্ম তারিখ এবং বিজ্ঞপ্তিতে উল্লিখিত তারিখ দিয়ে সঠিক বয়স হিসাব করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#334155]">
                  জন্ম তারিখ (Date of Birth)
                </span>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full rounded-xl border border-[#cbd5e1] px-3.5 py-2.5 text-sm"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#334155]">
                  হিসাবের তারিখ (বিজ্ঞপ্তির তারিখ)
                </span>
                <input
                  type="date"
                  value={asOf}
                  onChange={(e) => setAsOf(e.target.value)}
                  className="w-full rounded-xl border border-[#cbd5e1] px-3.5 py-2.5 text-sm"
                />
              </label>
            </div>

            {ageResult && (
              <div className="rounded-2xl border border-blue-200 bg-[#eff6ff] p-5">
                <div className="text-xs font-bold text-[#1e73be]">আপনার সঠিক বয়স</div>
                <div className="mt-1 text-2xl font-extrabold text-[#0f172a]">
                  {toBnDigits(ageResult.years)} বছর, {toBnDigits(ageResult.months)} মাস,{" "}
                  {toBnDigits(ageResult.days)} দিন
                </div>
                <div className="mt-3">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                      ageResult.eligibleGeneral
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {ageResult.eligibleGeneral
                      ? "✓ সাধারণ সরকারি চাকরির বয়সসীমা (১৮-৩২ বছর) অনুযায়ী যোগ্য"
                      : "✕ সাধারণ বয়সসীমা (১৮-৩২ বছর) এর বাইরে"}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. TELETALK PHOTO & SIGNATURE RESIZER */}
        {tab === "photo" && (
          <div className="max-w-xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0f172a]">
                টেলিটক ছবি ও স্বাক্ষর রিসাইজার
              </h2>
              <p className="text-sm text-[#64748b]">
                টেলিটক অনলাইন আবেদনের সঠিক মাপে (ছবি ৩০০×৩০০ px, স্বাক্ষর ৩০০×৮০ px) ছবি তৈরি করে ডাউনলোড করুন।
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setResizeMode("photo");
                  setCropStyle("cover");
                  setPosY(12);
                  setPosX(50);
                  setZoom(100);
                }}
                className={`rounded-xl border px-4 py-2 text-sm font-bold ${
                  resizeMode === "photo"
                    ? "border-[#1e73be] bg-[#1e73be] text-white"
                    : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155]"
                }`}
              >
                ছবি (300 × 300 px)
              </button>
              <button
                type="button"
                onClick={() => {
                  setResizeMode("signature");
                  setCropStyle("contain");
                  setPosY(50);
                  setPosX(50);
                  setZoom(100);
                }}
                className={`rounded-xl border px-4 py-2 text-sm font-bold ${
                  resizeMode === "signature"
                    ? "border-[#1e73be] bg-[#1e73be] text-white"
                    : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155]"
                }`}
              >
                স্বাক্ষর (300 × 80 px)
              </button>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFileSelect(e.target.files?.[0])}
                className="block w-full rounded-xl border border-dashed border-[#94a3b8] bg-[#f8fafc] p-4 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[#1e73be] file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-[#155a96]"
              />
            </div>

            {resizedDataUrl && (
              <div className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#047857]">
                  <span>
                    ✓ প্রস্তুত ({resizeMode === "photo" ? "300×300 px" : "300×80 px"} · ~{toBnDigits(resizedKb)} KB)
                  </span>
                  <a
                    href={resizedDataUrl}
                    download={
                      resizeMode === "photo"
                        ? "teletalk-photo-300x300.jpg"
                        : "teletalk-signature-300x80.jpg"
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e73be] px-3.5 py-2 text-white hover:bg-[#155a96]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    ডাউনলোড JPG
                  </a>
                </div>

                {/* Live Crop & Framing Controls so head is NEVER cut off */}
                <div className="space-y-3 rounded-xl border border-[#e2e8f0] bg-white p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#334155]">ক্রপ স্টাইল:</span>
                    <button
                      type="button"
                      onClick={() => setCropStyle("cover")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        cropStyle === "cover"
                          ? "bg-[#1e73be] text-white"
                          : "bg-[#f1f5f9] text-[#475569]"
                      }`}
                    >
                      পাসপোর্ট ফিল (মাথা নিরাপদ)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropStyle("contain")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        cropStyle === "contain"
                          ? "bg-[#1e73be] text-white"
                          : "bg-[#f1f5f9] text-[#475569]"
                      }`}
                    >
                      পুরো ছবি ফিট (কাটবে না)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[11px] font-bold text-[#475569]">
                        <span>উপর–নিচ অ্যাডজাস্ট</span>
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
                        <span>বাম–ডান অ্যাডজাস্ট</span>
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
                        <span>জুম (Zoom)</span>
                        <span>{toBnDigits(zoom)}%</span>
                      </span>
                      <input
                        type="range"
                        min={100}
                        max={200}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-full accent-[#1e73be]"
                      />
                    </label>
                  </div>
                </div>

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resizedDataUrl}
                  alt="Resized preview"
                  className="mx-auto rounded-lg border border-[#cbd5e1] bg-white shadow-sm"
                />
              </div>
            )}
          </div>
        )}

        {/* 3. SALARY CALCULATOR */}
        {tab === "salary" && (
          <div className="max-w-xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0f172a]">
                সরকারি চাকরির বেতন হিসাব (জাতীয় পে-স্কেল)
              </h2>
              <p className="text-sm text-[#64748b]">
                গ্রেড এবং কর্মস্থল নির্বাচন করে মূল বেতন, বাড়ি ভাড়া ও চিকিৎসা ভাতাসহ আনুমানিক মোট বেতন দেখুন।
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#334155]">
                  বেতন গ্রেড (১–২০)
                </span>
                <select
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#cbd5e1] px-3 py-2.5 text-sm font-semibold"
                >
                  {PAY_GRADES.map((g) => (
                    <option key={g.grade} value={g.grade}>
                      {g.title} — ৳{toBnDigits(g.basic)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#334155]">
                  কর্মস্থলের এলাকা
                </span>
                <select
                  value={area}
                  onChange={(e) =>
                    setArea(e.target.value as "dhaka" | "city" | "other")
                  }
                  className="w-full rounded-xl border border-[#cbd5e1] px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="dhaka">ঢাকা মেট্রোপলিটন</option>
                  <option value="city">অন্যান্য সিটি কর্পোরেশন</option>
                  <option value="other">জেলা / উপজেলা / অন্যান্য</option>
                </select>
              </label>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="space-y-2 text-sm text-[#1e293b]">
                <div className="flex justify-between">
                  <span>মূল বেতন (Basic Pay):</span>
                  <strong>৳ {toBnDigits(selectedGrade.basic)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>বাড়ি ভাড়া ভাতা ({toBnDigits(Math.round(houseRentRate * 100))}%):</span>
                  <strong>৳ {toBnDigits(houseRent)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>চিকিৎসা ভাতা:</span>
                  <strong>৳ {toBnDigits(medical)}</strong>
                </div>
                {tiffin > 0 && (
                  <div className="flex justify-between">
                    <span>টিফিন ভাতা:</span>
                    <strong>৳ {toBnDigits(tiffin)}</strong>
                  </div>
                )}
                <div className="flex justify-between border-t border-emerald-300 pt-2 text-base font-extrabold text-emerald-900">
                  <span>মোট আনুমানিক মাসিক বেতন:</span>
                  <span>৳ {toBnDigits(grossSalary)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. TELETALK SMS GENERATOR */}
        {tab === "sms" && (
          <div className="max-w-xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0f172a]">
                টেলিটক আবেদন ফি জমার SMS জেনারেটর
              </h2>
              <p className="text-sm text-[#64748b]">
                প্রতিষ্ঠানের কীওয়ার্ড, User ID ও PIN বসিয়ে ১৬২২২ নম্বরে পাঠানোর নির্ভুল SMS তৈরি করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[#334155]">
                  কীওয়ার্ড (যেমন: BPDB)
                </span>
                <input
                  type="text"
                  value={smsKeyword}
                  onChange={(e) => setSmsKeyword(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-[#cbd5e1] px-3 py-2 text-sm font-bold uppercase"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[#334155]">
                  User ID
                </span>
                <input
                  type="text"
                  value={smsUserId}
                  onChange={(e) => setSmsUserId(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-[#cbd5e1] px-3 py-2 text-sm font-bold uppercase"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[#334155]">
                  PIN (২য় SMS এর জন্য)
                </span>
                <input
                  type="text"
                  value={smsPin}
                  onChange={(e) => setSmsPin(e.target.value)}
                  className="w-full rounded-xl border border-[#cbd5e1] px-3 py-2 text-sm font-bold"
                />
              </label>
            </div>

            {[
              {
                key: "sms1",
                title: "১ম SMS (16222 নম্বরে পাঠান)",
                body: `${smsKeyword || "KEYWORD"} ${smsUserId || "USERID"}`,
              },
              {
                key: "sms2",
                title: "২য় SMS (ফিরতি PIN পাওয়ার পর 16222 নম্বরে পাঠান)",
                body: `${smsKeyword || "KEYWORD"} YES ${smsPin || "PIN"}`,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[#64748b]">
                    {item.title}
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-[#0f172a]">
                    {item.body}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(item.key, item.body)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e73be] px-3 py-2 text-xs font-bold text-white hover:bg-[#155a96]"
                >
                  {copiedKey === item.key ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedKey === item.key ? "কপি হয়েছে" : "কপি"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 5. GPA CALCULATOR */}
        {tab === "gpa" && (
          <div className="max-w-xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0f172a]">
                GPA ও CGPA ক্যালকুলেটর
              </h2>
              <p className="text-sm text-[#64748b]">
                প্রতিটি বিষয় বা সেমিস্টারের গ্রেড পয়েন্ট লিখে গড় GPA/CGPA বের করুন।
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gpaRows.map((val, idx) => (
                <label key={idx} className="block">
                  <span className="mb-1 block text-xs font-semibold text-[#475569]">
                    বিষয় / সেমিস্টার {toBnDigits(idx + 1)}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="5"
                    value={val}
                    onChange={(e) => {
                      const next = [...gpaRows];
                      next[idx] = e.target.value;
                      setGpaRows(next);
                    }}
                    className="w-full rounded-xl border border-[#cbd5e1] px-3 py-2 text-sm font-bold"
                  />
                </label>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setGpaRows((r) => [...r, "4.0"])}
                className="rounded-xl border border-[#1e73be] px-3.5 py-2 text-xs font-bold text-[#1e73be] hover:bg-[#eff6ff]"
              >
                + আরও বিষয় যোগ করুন
              </button>
              {gpaRows.length > 1 && (
                <button
                  type="button"
                  onClick={() => setGpaRows((r) => r.slice(0, -1))}
                  className="rounded-xl border border-[#cbd5e1] px-3.5 py-2 text-xs font-bold text-[#475569]"
                >
                  শেষেরটি বাদ দিন
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
              <div className="text-xs font-bold text-indigo-700">আপনার গড় GPA / CGPA</div>
              <div className="mt-1 text-3xl font-extrabold text-indigo-950">
                {toBnDigits(avgGpa)}
              </div>
            </div>
          </div>
        )}

        {/* 6. TAKA IN WORDS */}
        {tab === "taka" && (
          <div className="max-w-xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0f172a]">
                টাকা কথায় লেখা (ব্যাংক ড্রাফট / ফরম পূরণের জন্য)
              </h2>
              <p className="text-sm text-[#64748b]">
                যেকোনো অঙ্ক লিখুন — সাথে সাথেই ফরম্যাটেড সংখ্যা এবং ইংরেজি কথায় রূপান্তর দেখুন।
              </p>
            </div>

            <input
              type="text"
              value={takaInput}
              onChange={(e) => setTakaInput(e.target.value)}
              placeholder="যেমন: 25500"
              className="w-full rounded-xl border border-[#cbd5e1] px-4 py-3 text-lg font-bold text-[#0f172a]"
            />

            <div className="space-y-3 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-5">
              <div>
                <div className="text-xs font-bold text-[#64748b]">বাংলা সংখ্যায়</div>
                <div className="mt-0.5 text-xl font-extrabold text-[#0f172a]">
                  ৳ {toBnDigits(parsedTaka)} টাকা মাত্র
                </div>
              </div>
              <div className="border-t border-[#e2e8f0] pt-3">
                <div className="text-xs font-bold text-[#64748b]">ইংরেজি কথায় (In Words)</div>
                <div className="mt-0.5 text-base font-bold text-[#1e73be]">
                  {numberToEnglishWords(parsedTaka)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
