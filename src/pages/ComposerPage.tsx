import { useMemo, useState } from "react";
import { RotateCcw, Eye, PenLine, Check, Film } from "lucide-react";
import { EnvelopeSeal } from "@/src/components/EnvelopeSeal";
import { ParchmentLetter } from "@/src/components/ParchmentLetter";
import { CinemaScene } from "@/src/components/CinemaScene";
import { MediaControls } from "@/src/components/MediaControls";
import { QrShareCard } from "@/src/components/QrShareCard";
import { playWaxCrackSound } from "@/src/utils/audio";
import { saveLetterLink } from "@/src/utils/archive";
import {
  ASSETS,
  FONT_OPTIONS,
  SEAL_COLORS,
  THEMES,
  type FontStyle,
  type SealColor,
  type ThemeKey,
} from "@/src/types";

interface ComposerPageProps {
  onNavigate: (path: string) => void;
}

export function ComposerPage({ onNavigate }: ComposerPageProps) {
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState("");
  const [theme, setTheme] = useState<ThemeKey>("custom");
  const [fontStyle, setFontStyle] = useState<FontStyle>("amiri");
  const [sealColor, setSealColor] = useState<SealColor>("crimson");
  const [message, setMessage] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [musicPreset, setMusicPreset] = useState("");
  const [customMusicUrl, setCustomMusicUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Live preview state
  const [previewMode, setPreviewMode] = useState<"envelope" | "letter" | "cinema">("envelope");
  const [previewCracked, setPreviewCracked] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewShownCount, setPreviewShownCount] = useState(0);

  // Created result state
  const [createdLinks, setCreatedLinks] = useState<{
    id: string;
    recipientUrl: string;
    editorUrl: string;
    recipientName: string;
  } | null>(null);

  const paragraphs = useMemo(
    () =>
      message
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    [message]
  );

  const previewParagraphs =
    paragraphs.length > 0
      ? paragraphs
      : [
          "اكتب سطورك هنا لترى كيف يظهر حبر رسالتك على الورق القطني.",
          "كل سطر تكتبه ينساب بهدوء بعد كسر الختم الشمعي.",
        ];

  function triggerPreviewOpen() {
    if (previewCracked) return;
    playWaxCrackSound();
    setPreviewCracked(true);
    setTimeout(() => setPreviewOpen(true), 220);
    setTimeout(() => {
      setPreviewMode("letter");
      setPreviewShownCount(0);
      previewParagraphs.forEach((_, idx) => {
        setTimeout(() => {
          setPreviewShownCount((prev) => Math.max(prev, idx + 1));
        }, 250 + idx * 650);
      });
    }, 1050);
  }

  function resetPreview() {
    setPreviewMode("envelope");
    setPreviewCracked(false);
    setPreviewOpen(false);
    setPreviewShownCount(0);
  }

  function insertStarter(line: string) {
    setMessage((prev) => (prev.trim() ? `${prev.trim()}\n${line}` : line));
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!recipientName.trim() || paragraphs.length === 0) {
      setError("اكتب اسم المستلم وفقرة واحدة على الأقل قبل ختم الرسالة.");
      return;
    }

    const finalMusicUrl =
      musicPreset === "CUSTOM" ? customMusicUrl.trim() : musicPreset.trim();

    setLoading(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          senderName: senderName.trim(),
          theme,
          fontStyle,
          sealColor,
          paragraphs,
          photoUrl: photoUrl.trim() || null,
          photoCaption: photoCaption.trim() || null,
          musicUrl: finalMusicUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.id || !data.editToken) {
        setError(data?.error || "تعذر إنشاء الرسالة. حاول مرة أخرى.");
        return;
      }

      const origin = window.location.origin;
      const recipientUrl = `${origin}/m/${data.id}`;
      const editorUrl = `${origin}/editor/${data.editToken}`;

      saveLetterLink({
        id: data.id,
        editToken: data.editToken,
        recipientName: data.recipientName,
        theme: data.theme,
        sealColor: data.sealColor,
        createdAt: data.createdAt,
        expiresAt: data.expiresAt,
      });

      setCreatedLinks({
        id: data.id,
        recipientUrl,
        editorUrl,
        recipientName: data.recipientName,
      });
    } catch {
      setError("تعذر الاتصال بالخادم. تأكد من تشغيل التطبيق ثم حاول مجددًا.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-20">
      {/* Editorial Hero Header */}
      <div className="max-w-2xl mb-10 sm:mb-12">
        <p className="text-xs text-[#e2be8a]/90 mb-3 tracking-wide">
          ظرف مختوم · حبر يظهر سطرًا بسطر · مشهد سينمائي وموسيقى هادئة
        </p>
        <h1 className="font-amiri text-4xl sm:text-5xl font-bold text-[#f7efe3] leading-[1.25] text-balance">
          أهدِ شعورًا يُفتح بلمسة ويُقرأ كرسالة ورقية حقيقية
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#c4b3a1] leading-relaxed">
          اكتب كلماتك، أرفق صورة للمشهد السينمائي مع نغمة هادئة، ثم شارك رابطًا خاصًا بصلاحية 90 يومًا لتتبّع لحظة الفتح وقراءة الرد.
        </p>
      </div>

      {/* Balanced 2-Column Studio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Composer or Created Share Suite */}
        <section className="lg:col-span-6 rounded-2xl bg-[#1a1310]/92 border border-[#e2be8a]/16 p-6 sm:p-8 shadow-2xl backdrop-blur-sm">
          {createdLinks ? (
            <div className="soft-fade">
              <div className="flex items-center gap-2.5 text-[#e2be8a] text-sm font-semibold mb-2">
                <Check className="w-4 h-4" />
                <span>تم ختم رسالتك بنجاح</span>
              </div>
              <h2 className="font-amiri text-3xl font-bold text-[#f7efe3] mb-2">
                رسالة إلى {createdLinks.recipientName} جاهزة للإرسال
              </h2>
              <p className="text-sm text-[#c4b3a1] mb-6 leading-relaxed">
                أرسل رابط المستلم لمن تحب، واحتفظ برابط المحرّر الخاص بك لمتابعة لحظة الفتح وقراءة الرد.
              </p>

              <QrShareCard
                recipientUrl={createdLinks.recipientUrl}
                editorUrl={createdLinks.editorUrl}
                recipientName={createdLinks.recipientName}
                onNavigate={onNavigate}
              />

              <button
                type="button"
                onClick={() => {
                  setCreatedLinks(null);
                  setRecipientName("");
                  setSenderName("");
                  setMessage("");
                  setPhotoUrl("");
                  setPhotoCaption("");
                  setMusicPreset("");
                  setCustomMusicUrl("");
                  resetPreview();
                }}
                className="mt-6 w-full py-3 px-4 rounded-xl border border-[#46362e] text-[#f4ecdf] text-sm font-medium hover:bg-[#241b16] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <PenLine className="w-4 h-4" />
                كتابة رسالة جديدة
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Recipient + Signature */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="recipient-name"
                    className="block text-xs font-medium text-[#d2c0ad] mb-2"
                  >
                    اسم المستلم على الظرف
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    maxLength={80}
                    value={recipientName}
                    onChange={(e) => {
                      setRecipientName(e.target.value);
                      setError("");
                    }}
                    placeholder="مثال: سارة، صديقي العزيز"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] placeholder:text-[#7e6d60] text-sm focus:border-[#e2be8a]/70 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sender-name"
                    className="block text-xs font-medium text-[#d2c0ad] mb-2"
                  >
                    التوقيع (اختياري)
                  </label>
                  <input
                    id="sender-name"
                    type="text"
                    maxLength={80}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="مثال: عمر"
                    className="w-full px-4 py-3 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] placeholder:text-[#7e6d60] text-sm focus:border-[#e2be8a]/70 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Occasion Theme Segmented Buttons */}
              <div>
                <span className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  المناسبة
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
                    const active = theme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTheme(key)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer border whitespace-nowrap ${
                          active
                            ? "bg-[#e2be8a]/15 border-[#e2be8a]/70 text-[#f7efe3]"
                            : "bg-[#120d0b] border-[#332620] text-[#b8a594] hover:border-[#4e3b31] hover:text-[#f4ecdf]"
                        }`}
                      >
                        {THEMES[key].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Wax Seal Color Swatches */}
              <div>
                <span className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  لون الختم الشمعي
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {SEAL_COLORS.map((s) => {
                    const active = sealColor === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setSealColor(s.key)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? "bg-[#251c17] border-[#e2be8a]/75 text-[#f7efe3]"
                            : "bg-[#120d0b] border-[#332620] text-[#b8a594] hover:border-[#4e3b31]"
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: s.swatch }}
                        />
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ink Font Selector with Live Specimens */}
              <div>
                <span className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  خط الحبر
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {FONT_OPTIONS.map((f) => {
                    const active = fontStyle === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFontStyle(f.key)}
                        className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                          active
                            ? "bg-[#e2be8a]/12 border-[#e2be8a]/70 text-[#f7efe3]"
                            : "bg-[#120d0b] border-[#332620] text-[#c2b09e] hover:border-[#4e3b31]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold">{f.label}</span>
                          <span className="text-[11px] text-[#a79585]">{f.desc}</span>
                        </div>
                        <p className={`${f.className} text-sm text-[#e9dcc9] truncate`}>
                          {f.specimen}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Letter Body Textarea */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="letter-body"
                    className="text-xs font-medium text-[#d2c0ad]"
                  >
                    نص الرسالة (كل سطر يظهر فقرة مستقلة)
                  </label>
                  <span className="text-xs text-[#9c8b7b] tabular-nums">
                    {paragraphs.length} فقرات
                  </span>
                </div>
                <textarea
                  id="letter-body"
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setError("");
                  }}
                  placeholder="اكتب كلماتك هنا بصدق... كل سطر جديد سيظهر بتدرّج الحبر بعد كسر الشمع."
                  required
                  className={`w-full px-4 py-3.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] placeholder:text-[#7e6d60] text-base leading-relaxed focus:border-[#e2be8a]/70 focus:outline-none transition-colors resize-y ${
                    fontStyle === "amiri"
                      ? "font-amiri text-lg"
                      : fontStyle === "tajawal"
                      ? "font-tajawal"
                      : "font-cairo"
                  }`}
                />

                {/* Quiet Starter Suggestions */}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {THEMES[theme].starters.map((starter, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => insertStarter(starter)}
                      className="text-[11px] text-[#bda996] hover:text-[#e2be8a] border border-[#342721] hover:border-[#e2be8a]/40 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer text-right"
                    >
                      + {starter}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cinematic Photo + Music Controls */}
              <MediaControls
                photoUrl={photoUrl}
                onPhotoUrlChange={(url) => {
                  setPhotoUrl(url);
                  if (url) setPreviewMode("cinema");
                }}
                photoCaption={photoCaption}
                onPhotoCaptionChange={setPhotoCaption}
                musicPreset={musicPreset}
                onMusicPresetChange={setMusicPreset}
                customMusicUrl={customMusicUrl}
                onCustomMusicUrlChange={setCustomMusicUrl}
                onUploadingChange={setUploadingPhoto}
                onError={setError}
              />

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#3c1919]/70 border border-[#a94242]/50 text-[#ffd5d5] text-sm"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || uploadingPhoto}
                className="w-full py-3.5 px-6 rounded-xl bg-[#e2be8a] text-[#17110e] font-bold text-sm sm:text-base hover:bg-[#ecd1a8] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading
                  ? "جاري ختم الرسالة..."
                  : uploadingPhoto
                  ? "بانتظار رفع الصورة..."
                  : "ختم الرسالة وتوليد الرابط"}
              </button>
            </form>
          )}
        </section>

        {/* Live Interactive Preview Stage */}
        <aside className="lg:col-span-6 lg:sticky lg:top-8 flex flex-col items-center">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4 px-1">
            <span className="text-xs font-medium text-[#cbb8a4]">
              معاينة حيّة
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#18120f] border border-[#332620]">
              <button
                type="button"
                onClick={resetPreview}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  previewMode === "envelope"
                    ? "bg-[#e2be8a] text-[#17110e]"
                    : "text-[#b8a594] hover:text-[#f4ecdf]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                الظرف
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewMode("letter");
                  setPreviewCracked(true);
                  setPreviewOpen(true);
                  setPreviewShownCount(previewParagraphs.length);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  previewMode === "letter"
                    ? "bg-[#e2be8a] text-[#17110e]"
                    : "text-[#b8a594] hover:text-[#f4ecdf]"
                }`}
              >
                الورقة
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("cinema")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  previewMode === "cinema"
                    ? "bg-[#e2be8a] text-[#17110e]"
                    : "text-[#b8a594] hover:text-[#f4ecdf]"
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                السينما
              </button>
            </div>
          </div>

          <div className="w-full min-h-[380px] sm:min-h-[440px] rounded-2xl bg-[#140e0b]/55 border border-[#e2be8a]/12 p-6 sm:p-10 flex flex-col items-center justify-center">
            {previewMode === "envelope" ? (
              <>
                <EnvelopeSeal
                  recipientName={recipientName}
                  senderName={senderName}
                  theme={theme}
                  fontStyle={fontStyle}
                  sealColor={sealColor}
                  isCracked={previewCracked}
                  isOpen={previewOpen}
                  onBreakSeal={triggerPreviewOpen}
                  size="preview"
                  hint="جرّب لمس الختم لاختبار لحظة الفتح"
                  peekText={previewParagraphs[0]}
                />
                {previewCracked && (
                  <button
                    type="button"
                    onClick={resetPreview}
                    className="mt-6 inline-flex items-center gap-1.5 text-xs text-[#e2be8a] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    إعادة إغلاق الظرف
                  </button>
                )}
              </>
            ) : previewMode === "letter" ? (
              <div className="w-full space-y-4">
                <ParchmentLetter
                  recipientName={recipientName.trim() || "صديق عزيز"}
                  senderName={senderName}
                  theme={theme}
                  fontStyle={fontStyle}
                  paragraphs={previewParagraphs}
                  shownCount={previewShownCount}
                  createdAt={new Date().toISOString()}
                />
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={resetPreview}
                    className="inline-flex items-center gap-1.5 text-xs text-[#cbb8a4] hover:text-[#f7efe3] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    العودة إلى الظرف المختوم
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full space-y-3">
                <CinemaScene
                  photoUrl={photoUrl.trim() || ASSETS.waxSeal}
                  caption={
                    photoCaption.trim() ||
                    "تظهر هنا صورتك المختارة وكلمتك الختامية بحركة سينمائية هادئة بعد قراءة الرسالة."
                  }
                  recipientName={recipientName.trim() || "صديق عزيز"}
                  fontStyle={fontStyle}
                  compact
                />
                {!photoUrl.trim() && (
                  <p className="text-center text-xs text-[#a89583]">
                    ارفع صورة من جهازك أو ألصق رابطًا مباشرًا لاستبدال صورة المعاينة.
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Editorial 3-Step Ritual Section */}
      <section
        id="how-it-works"
        className="mt-20 pt-12 border-t border-[#e2be8a]/15 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12"
      >
        <div>
          <span className="text-xs font-mono tabular-nums text-[#e2be8a]">01</span>
          <h3 className="font-amiri text-2xl font-bold text-[#f7efe3] mt-2">
            اكتب كلماتك بصدق
          </h3>
          <p className="mt-2 text-sm text-[#bda996] leading-relaxed">
            رتّب رسالتك في فقرات قصيرة؛ كل سطر يُكتب يخرج منفردًا على ورق قطني ناعم بإيقاع هادئ.
          </p>
        </div>
        <div>
          <span className="text-xs font-mono tabular-nums text-[#e2be8a]">02</span>
          <h3 className="font-amiri text-2xl font-bold text-[#f7efe3] mt-2">
            أضف المشهد السينمائي والنغمة
          </h3>
          <p className="mt-2 text-sm text-[#bda996] leading-relaxed">
            ارفع صورة للذكرى مع كلمة ختامية واختر مقطوعة بيانو أو أوتار هادئة تبدأ بالتدرّج عند فتح الظرف.
          </p>
        </div>
        <div>
          <span className="text-xs font-mono tabular-nums text-[#e2be8a]">03</span>
          <h3 className="font-amiri text-2xl font-bold text-[#f7efe3] mt-2">
            تتبّع الفتح واستقبل الرد
          </h3>
          <p className="mt-2 text-sm text-[#bda996] leading-relaxed">
            من رابط المحرّر الخاص بك ترى متى فُتح الظرف وكم مرة قُرئ، كما يصلك رد المستلم مباشرة.
          </p>
        </div>
      </section>
    </div>
  );
}
