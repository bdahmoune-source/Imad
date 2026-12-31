export type ThemeKey = "love" | "birthday" | "gratitude" | "custom";
export type FontStyle = "amiri" | "cairo" | "tajawal";
export type SealColor = "crimson" | "gold" | "navy" | "emerald";

export interface EnvelopeMeta {
  id: string;
  recipientName: string;
  senderName: string;
  theme: ThemeKey;
  fontStyle: FontStyle;
  sealColor: SealColor;
  paragraphCount: number;
  hasPhoto?: boolean;
  hasMusic?: boolean;
  musicUrl?: string | null;
  replyText: string | null;
  repliedAt: string | null;
  expiresAt: string;
  isExpired: boolean;
  createdAt: string;
}

export interface MessagePayload {
  id: string;
  recipientName: string;
  senderName?: string;
  theme: ThemeKey;
  fontStyle: FontStyle;
  sealColor: SealColor;
  paragraphs: string[];
  photoUrl?: string | null;
  photoCaption?: string | null;
  musicUrl?: string | null;
  replyText: string | null;
  repliedAt: string | null;
  expiresAt: string;
  isExpired: boolean;
  openedAt?: string | null;
  openCount?: number;
  createdAt?: string;
}

export interface EditorStatus {
  id: string;
  editToken: string;
  recipientName: string;
  senderName: string;
  theme: ThemeKey;
  fontStyle: FontStyle;
  sealColor: SealColor;
  paragraphs: string[];
  photoUrl?: string | null;
  photoCaption?: string | null;
  musicUrl?: string | null;
  openedAt: string | null;
  openCount: number;
  replyText: string | null;
  repliedAt: string | null;
  expiresAt: string;
  isExpired: boolean;
  createdAt: string;
}

export interface SavedLetterLink {
  id: string;
  editToken: string;
  recipientName: string;
  theme: ThemeKey;
  sealColor: SealColor;
  createdAt: string;
  expiresAt: string;
}

export const MUSIC_PRESETS: Array<{ value: string; label: string; desc: string }> = [
  { value: "", label: "بدون موسيقى", desc: "صمت وهدوء كامل" },
  { value: "preset:piano", label: "بيانو هادئ", desc: "نغمات دافئة مدمجة" },
  { value: "preset:nocturne", label: "نسيم ليلي", desc: "مقطوعة تأملية خافتة" },
  { value: "preset:strings", label: "أوتار دافئة", desc: "خلفية سينمائية ناعمة" },
  { value: "CUSTOM", label: "رابط مخصص (.mp3)", desc: "أضف ملفك الصوتي المباشر" },
];

export function getMusicLabel(musicUrl?: string | null): string {
  if (!musicUrl) return "بدون موسيقى";
  const preset = MUSIC_PRESETS.find((m) => m.value === musicUrl);
  return preset ? preset.label : "موسيقى مخصصة";
}

export const ASSETS = {
  waxSeal: "/src/assets/images/wax_seal_emblem_1798751137974.jpg",
  deskBackdrop: "/src/assets/images/candlelit_desk_backdrop_1798751136894.jpg",
  parchment: "/src/assets/images/archival_parchment_sheet_1798751136630.jpg",
} as const;

export const THEMES: Record<
  ThemeKey,
  {
    label: string;
    subtitle: string;
    envelopeTop: string;
    envelopeBody: string;
    envelopeEdge: string;
    envelopeLiner: string;
    inkAccent: string;
    paperRule: string;
    starters: string[];
  }
> = {
  love: {
    label: "الحب والمودّة",
    subtitle: "رسالة دافئة من القلب",
    envelopeTop: "#331e1b",
    envelopeBody: "#271714",
    envelopeEdge: "rgba(226, 190, 138, 0.2)",
    envelopeLiner: "#4a2a26",
    inkAccent: "#7c2d26",
    paperRule: "rgba(124, 45, 38, 0.22)",
    starters: [
      "إلى من يغيّر تفاصيل يومي دون أن يشعر،",
      "أكتب لك اليوم لأن بعض الكلمات لا تحتمل الانتظار أكثر،",
      "شكرًا لأنك تجعل الأماكن العادية تشبه البيت.",
    ],
  },
  birthday: {
    label: "عيد ميلاد",
    subtitle: "أمنية عام جديد يشبهك",
    envelopeTop: "#2b2419",
    envelopeBody: "#211b13",
    envelopeEdge: "rgba(226, 190, 138, 0.28)",
    envelopeLiner: "#3e311f",
    inkAccent: "#8a5a19",
    paperRule: "rgba(138, 90, 25, 0.22)",
    starters: [
      "كل عام وأنت بخير، وأقرب لكل ما تحب،",
      "في مثل هذا اليوم وُلدت طاقة جميلة لا تشبه أحدًا،",
      "أتمنى لك عامًا مليئًا بالسكينة والضحكات الصادقة.",
    ],
  },
  gratitude: {
    label: "شكر وامتنان",
    subtitle: "تقدير صادق لموقف لا يُنسى",
    envelopeTop: "#1f2824",
    envelopeBody: "#181f1c",
    envelopeEdge: "rgba(205, 196, 174, 0.2)",
    envelopeLiner: "#2b3932",
    inkAccent: "#1f4c3d",
    paperRule: "rgba(31, 76, 61, 0.22)",
    starters: [
      "أردت أن أتوقف لحظة وأقول لك شكرًا من القلب،",
      "موقفك معي لم يمر عابرًا، بل ترك أثرًا عميقًا،",
      "وجود أمثالك يجعل الطريق أخف وأجمل.",
    ],
  },
  custom: {
    label: "على ذوقك",
    subtitle: "مساحة حرّة لكل ما تريد قوله",
    envelopeTop: "#29211d",
    envelopeBody: "#201916",
    envelopeEdge: "rgba(226, 190, 138, 0.2)",
    envelopeLiner: "#3a2f29",
    inkAccent: "#4d392b",
    paperRule: "rgba(77, 57, 43, 0.22)",
    starters: [
      "منذ مدة وأنا أرغب في كتابة هذه السطور لك،",
      "هذه رسالة قصيرة كي لا تنسى كم أقدّرك،",
      "احتفظ بهذه الكلمات متى احتجت لابتسامة هادئة.",
    ],
  },
};

export const FONT_OPTIONS: Array<{
  key: FontStyle;
  label: string;
  desc: string;
  className: string;
  specimen: string;
}> = [
  {
    key: "amiri",
    label: "Amiri",
    desc: "كلاسيكي يشبه الحبر",
    className: "font-amiri",
    specimen: "تبقى الكلمات الصادقة طويلاً",
  },
  {
    key: "cairo",
    label: "Cairo",
    desc: "عصري وواضح",
    className: "font-cairo",
    specimen: "تبقى الكلمات الصادقة طويلاً",
  },
  {
    key: "tajawal",
    label: "Tajawal",
    desc: "ناعم وهادئ",
    className: "font-tajawal",
    specimen: "تبقى الكلمات الصادقة طويلاً",
  },
];

export const SEAL_COLORS: Array<{
  key: SealColor;
  label: string;
  swatch: string;
  filter: string;
  shardColor: string;
}> = [
  {
    key: "crimson",
    label: "قرمزي",
    swatch: "#8f2323",
    filter: "none",
    shardColor: "#7e1d1d",
  },
  {
    key: "gold",
    label: "ذهبي عتيق",
    swatch: "#a87e2e",
    filter: "hue-rotate(36deg) saturate(0.95) brightness(1.18)",
    shardColor: "#9c7426",
  },
  {
    key: "navy",
    label: "كحلي ملكي",
    swatch: "#263f66",
    filter: "hue-rotate(210deg) saturate(0.8) brightness(0.98)",
    shardColor: "#1f3454",
  },
  {
    key: "emerald",
    label: "زمردي داكن",
    swatch: "#215442",
    filter: "hue-rotate(155deg) saturate(0.85) brightness(0.98)",
    shardColor: "#1c4838",
  },
];

export function getFontClass(fontStyle: FontStyle): string {
  if (fontStyle === "amiri") return "font-amiri";
  if (fontStyle === "tajawal") return "font-tajawal";
  return "font-cairo";
}

export function getSealMeta(sealColor: SealColor) {
  return SEAL_COLORS.find((s) => s.key === sealColor) ?? SEAL_COLORS[0];
}

export function formatArabicDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatArabicDateTime(iso: string): string {
  return new Date(iso).toLocaleString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getDaysRemaining(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}
