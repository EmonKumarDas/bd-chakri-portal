import {
  Briefcase,
  Building2,
  FileCheck,
  Globe,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Shield,
  Stethoscope,
} from "lucide-react";

export function TypeIcon({
  icon,
  className = "h-4 w-4",
}: {
  icon: string;
  className?: string;
}) {
  switch (icon) {
    case "landmark":
      return <Landmark className={className} />;
    case "shield":
      return <Shield className={className} />;
    case "building-2":
      return <Building2 className={className} />;
    case "graduation-cap":
      return <GraduationCap className={className} />;
    case "heart-handshake":
      return <HeartHandshake className={className} />;
    case "stethoscope":
      return <Stethoscope className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "globe":
      return <Globe className={className} />;
    case "file-check":
      return <FileCheck className={className} />;
    default:
      return <Briefcase className={className} />;
  }
}

export interface AccentPalette {
  badge: string;
  dot: string;
  activeBorder: string;
  iconBg: string;
}

const ACCENT_MAP: Record<string, AccentPalette> = {
  emerald: {
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-600",
    activeBorder: "border-emerald-700 bg-emerald-50/70",
    iconBg: "bg-emerald-100 text-emerald-800",
  },
  slate: {
    badge: "bg-slate-100 text-slate-800 border-slate-300",
    dot: "bg-slate-700",
    activeBorder: "border-slate-800 bg-slate-100/80",
    iconBg: "bg-slate-200 text-slate-800",
  },
  amber: {
    badge: "bg-amber-50 text-amber-900 border-amber-200",
    dot: "bg-amber-600",
    activeBorder: "border-amber-600 bg-amber-50/70",
    iconBg: "bg-amber-100 text-amber-800",
  },
  indigo: {
    badge: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dot: "bg-indigo-600",
    activeBorder: "border-indigo-700 bg-indigo-50/70",
    iconBg: "bg-indigo-100 text-indigo-800",
  },
  teal: {
    badge: "bg-teal-50 text-teal-800 border-teal-200",
    dot: "bg-teal-600",
    activeBorder: "border-teal-700 bg-teal-50/70",
    iconBg: "bg-teal-100 text-teal-800",
  },
  rose: {
    badge: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-600",
    activeBorder: "border-rose-700 bg-rose-50/70",
    iconBg: "bg-rose-100 text-rose-800",
  },
  blue: {
    badge: "bg-blue-50 text-blue-800 border-blue-200",
    dot: "bg-blue-600",
    activeBorder: "border-blue-700 bg-blue-50/70",
    iconBg: "bg-blue-100 text-blue-800",
  },
  violet: {
    badge: "bg-violet-50 text-violet-800 border-violet-200",
    dot: "bg-violet-600",
    activeBorder: "border-violet-700 bg-violet-50/70",
    iconBg: "bg-violet-100 text-violet-800",
  },
  orange: {
    badge: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-600",
    activeBorder: "border-orange-700 bg-orange-50/70",
    iconBg: "bg-orange-100 text-orange-800",
  },
};

export function getAccentPalette(accent: string): AccentPalette {
  return ACCENT_MAP[accent] ?? ACCENT_MAP.emerald;
}

const TYPE_ACCENT_BY_ID: Record<string, string> = {
  government: "emerald",
  defence: "slate",
  bank: "amber",
  education: "indigo",
  ngo: "teal",
  pharma: "rose",
  private: "blue",
  "online-apply": "violet",
  "exam-notice": "orange",
};

export function getTypePaletteById(typeId: string): AccentPalette {
  return getAccentPalette(TYPE_ACCENT_BY_ID[typeId] ?? "emerald");
}
