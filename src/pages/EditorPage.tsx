import { useEffect, useState } from "react";
import {
  RefreshCw,
  Trash2,
  Save,
  Check,
  ArrowRight,
  Eye,
  Share2,
  PenLine,
} from "lucide-react";
import { QrShareCard } from "@/src/components/QrShareCard";
import { MediaControls } from "@/src/components/MediaControls";
import { CinemaScene } from "@/src/components/CinemaScene";
import { removeSavedLetter } from "@/src/utils/archive";
import {
  FONT_OPTIONS,
  MUSIC_PRESETS,
  SEAL_COLORS,
  THEMES,
  formatArabicDate,
  formatArabicDateTime,
  getDaysRemaining,
  getMusicLabel,
  type EditorStatus,
  type FontStyle,
  type SealColor,
  type ThemeKey,
} from "@/src/types";

interface EditorPageProps {
  editToken: string;
  onNavigate: (path: string) => void;
}

export function EditorPage({ editToken, onNavigate }: EditorPageProps) {
  const [data, setData] = useState<EditorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"status" | "share" | "edit">("status");

  // Edit form fields
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState("");
  const [theme, setTheme] = useState<ThemeKey>("custom");
  const [fontStyle, setFontStyle] = useState<FontStyle>("amiri");
  const [sealColor, setSealColor] = useState<SealColor>("crimson");
  const [body, setBody] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [musicPreset, setMusicPreset] = useState("");
  const [customMusicUrl, setCustomMusicUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveError, setSaveError] = useState("");

  // In-page delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function syncForm(row: EditorStatus) {
    setRecipientName(row.recipientName);
    setSenderName(row.senderName || "");
    setTheme(row.theme);
    setFontStyle(row.fontStyle);
    setSealColor(row.sealColor);
    setBody(row.paragraphs.join("\n"));
    setPhotoUrl(row.photoUrl || "");
    setPhotoCaption(row.photoCaption || "");

    const rawMusic = row.musicUrl || "";
    const isPreset = MUSIC_PRESETS.some((p) => p.value === rawMusic && p.value !== "CUSTOM");
    if (!rawMusic) {
      setMusicPreset("");
      setCustomMusicUrl("");
    } else if (isPreset) {
      setMusicPreset(rawMusic);
      setCustomMusicUrl("");
    } else {
      setMusicPreset("CUSTOM");
      setCustomMusicUrl(rawMusic);
    }
  }

  async function fetchStatus(isManual = false) {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/editor/${encodeURIComponent(editToken)}`);
      if (!res.ok) {
        setError("رابط المحرّر غير صالح أو تم حذف الرسالة.");
        setData(null);
        return;
      }
      const row = (await res.json()) as EditorStatus;
      setData(row);
      syncForm(row);
    } catch {
      setError("تعذر الاتصال بالخادم لتحديث الحالة.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    fetchStatus();
  }, [editToken]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError("");
    setSaveMsg("");
    const paragraphs = body
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (!recipientName.trim() || paragraphs.length === 0) {
      setSaveError("يجب كتابة اسم المستلم وفقرة واحدة على الأقل.");
      return;
    }

    const finalMusicUrl =
      musicPreset === "CUSTOM" ? customMusicUrl.trim() : musicPreset.trim();

    setSaving(true);
    try {
      const res = await fetch(`/api/editor/${encodeURIComponent(editToken)}`, {
        method: "PATCH",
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
      const updated = await res.json();
      if (!res.ok) {
        setSaveError(updated?.error || "تعذر حفظ التعديلات.");
        return;
      }
      setData(updated as EditorStatus);
      setSaveMsg("تم حفظ التعديلات وتحديث محتوى الظرف والمشهد السينمائي بنجاح.");
      setTimeout(() => setSaveMsg(""), 3500);
    } catch {
      setSaveError("تعذر الاتصال بالخادم.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/editor/${encodeURIComponent(editToken)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        removeSavedLetter(editToken);
        onNavigate("/archive");
      }
    } catch {
      setError("تعذر حذف الرسالة.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="relative z-10 min-h-[70vh] flex items-center justify-center px-6">
        <p className="font-amiri text-2xl text-[#e7dbc7]">جاري تحميل حالة الرسالة...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="relative z-10 min-h-[70vh] flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-[#1a1310]/92 border border-[#3a2c25] p-8 text-center">
          <h1 className="font-amiri text-3xl font-bold text-[#f7efe3]">
            رابط المحرّر غير صالح
          </h1>
          <p className="mt-3 text-sm text-[#c4b3a1]">
            {error || "تأكد من الرابط الكامل أو أن الرسالة لم تُحذف."}
          </p>
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e2be8a] text-[#17110e] text-sm font-bold hover:bg-[#ecd1a8] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            العودة للرئيسية
          </button>
        </div>
      </div>
    );
  }

  const origin = window.location.origin;
  const recipientUrl = `${origin}/m/${data.id}`;
  const editorUrl = `${origin}/editor/${data.editToken}`;
  const daysLeft = getDaysRemaining(data.expiresAt);

  return (
    <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-24">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs text-[#cbb8a4] mb-1.5">
            لوحة تتبّع الرسالة · {THEMES[data.theme].label} · أُنشئت في{" "}
            {formatArabicDate(data.createdAt)}
            {data.musicUrl ? ` · ${getMusicLabel(data.musicUrl)}` : ""}
          </p>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#f7efe3]">
            رسالة إلى {data.recipientName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => fetchStatus(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#46362e] bg-[#1a1310]/80 text-xs font-medium text-[#e7dbc7] hover:bg-[#241b16] transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          تحديث الحالة
        </button>
      </div>

      {/* Clean Single-Row Summary Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#e2be8a]/16 rounded-2xl bg-[#1a1310]/90 overflow-hidden mb-8">
        <div className="p-6 border-b sm:border-b-0 sm:border-l border-[#e2be8a]/12">
          <p className="text-xs text-[#b8a594]">حالة الفتح</p>
          <p className="mt-2 text-lg font-bold text-[#f7efe3]">
            {data.openedAt ? "تم كسر الختم وفتحها" : "مختومة — لم تُفتح بعد"}
          </p>
          {data.openedAt && (
            <p className="mt-1 text-xs text-[#c4b3a1]">
              أول فتح: {formatArabicDateTime(data.openedAt)}
            </p>
          )}
        </div>
        <div className="p-6 border-b sm:border-b-0 sm:border-l border-[#e2be8a]/12">
          <p className="text-xs text-[#b8a594]">عدد مرات القراءة</p>
          <p className="mt-2 text-3xl font-bold text-[#e2be8a] tabular-nums">
            {data.openCount}
          </p>
          <p className="mt-1 text-xs text-[#c4b3a1]">مرة</p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[#b8a594]">الصلاحية المتبقية</p>
          <p className="mt-2 text-3xl font-bold text-[#f7efe3] tabular-nums">
            {data.isExpired ? "0" : daysLeft}
          </p>
          <p className="mt-1 text-xs text-[#c4b3a1]">
            {data.isExpired
              ? "انتهت الصلاحية"
              : `يومًا (تنتهي ${formatArabicDate(data.expiresAt)})`}
          </p>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#18120f] border border-[#332620] w-fit mb-6">
        <button
          type="button"
          onClick={() => setTab("status")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === "status"
              ? "bg-[#e2be8a] text-[#17110e] font-bold"
              : "text-[#c4b3a1] hover:text-[#f7efe3]"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          الرد والتفاصيل
        </button>
        <button
          type="button"
          onClick={() => setTab("share")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === "share"
              ? "bg-[#e2be8a] text-[#17110e] font-bold"
              : "text-[#c4b3a1] hover:text-[#f7efe3]"
          }`}
        >
          <Share2 className="w-3.5 h-3.5" />
          المشاركة و QR
        </button>
        <button
          type="button"
          onClick={() => setTab("edit")}
          disabled={data.isExpired}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 ${
            tab === "edit"
              ? "bg-[#e2be8a] text-[#17110e] font-bold"
              : "text-[#c4b3a1] hover:text-[#f7efe3]"
          }`}
        >
          <PenLine className="w-3.5 h-3.5" />
          تعديل الرسالة
        </button>
      </div>

      {/* Tab Content */}
      <div className="rounded-2xl bg-[#1a1310]/92 border border-[#e2be8a]/16 p-6 sm:p-8 shadow-2xl">
        {tab === "status" && (
          <div className="space-y-8 soft-fade">
            {/* Recipient Reply */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-amiri text-2xl font-bold text-[#f7efe3]">
                  رد المستلم
                </h2>
                {data.repliedAt && (
                  <span className="text-xs text-[#b8a594]">
                    {formatArabicDateTime(data.repliedAt)}
                  </span>
                )}
              </div>
              {data.replyText ? (
                <blockquote className="p-6 rounded-xl bg-[#f4ecdf] text-[#221914] font-amiri text-xl leading-[2] border border-[#d5c3a7]/60 whitespace-pre-wrap">
                  {data.replyText}
                </blockquote>
              ) : (
                <div className="p-6 rounded-xl bg-[#130e0c] border border-dashed border-[#3a2c25] text-sm text-[#b8a594]">
                  لم يصل رد بعد. عندما يكتب {data.recipientName} رده بعد فتح الرسالة سيظهر هنا مباشرة.
                </div>
              )}
            </div>

            {/* Original Paragraphs Preview */}
            <div className="pt-6 border-t border-[#e2be8a]/12">
              <h3 className="text-sm font-semibold text-[#e2be8a] mb-3">
                نص رسالتك المحفوظ
              </h3>
              <div className="space-y-3 text-sm sm:text-base text-[#e3d6c6] leading-relaxed">
                {data.paragraphs.map((p, i) => (
                  <p key={i} className="whitespace-pre-wrap">
                    {p}
                  </p>
                ))}
              </div>
            </div>

            {/* Attached Cinema Scene Preview */}
            {data.photoUrl && (
              <div className="pt-6 border-t border-[#e2be8a]/12">
                <CinemaScene
                  photoUrl={data.photoUrl}
                  caption={data.photoCaption}
                  recipientName={data.recipientName}
                  fontStyle={data.fontStyle}
                  compact
                />
              </div>
            )}
          </div>
        )}

        {tab === "share" && (
          <div className="soft-fade">
            <QrShareCard
              recipientUrl={recipientUrl}
              editorUrl={editorUrl}
              recipientName={data.recipientName}
              onNavigate={onNavigate}
            />
          </div>
        )}

        {tab === "edit" && (
          <form onSubmit={handleSave} className="space-y-5 soft-fade">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  اسم المستلم
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] text-sm focus:border-[#e2be8a]/70 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  التوقيع
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] text-sm focus:border-[#e2be8a]/70 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  المناسبة
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as ThemeKey)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] text-sm focus:border-[#e2be8a]/70 focus:outline-none"
                >
                  {(Object.keys(THEMES) as ThemeKey[]).map((k) => (
                    <option key={k} value={k}>
                      {THEMES[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#d2c0ad] mb-2">
                  خط الحبر
                </label>
                <select
                  value={fontStyle}
                  onChange={(e) => setFontStyle(e.target.value as FontStyle)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] text-sm focus:border-[#e2be8a]/70 focus:outline-none"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label} ({f.desc})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#d2c0ad] mb-2">
                لون الختم
              </span>
              <div className="flex flex-wrap gap-2">
                {SEAL_COLORS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSealColor(s.key)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                      sealColor === s.key
                        ? "border-[#e2be8a] text-[#f7efe3] bg-[#251c17]"
                        : "border-[#332620] text-[#b8a594] bg-[#120d0b]"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: s.swatch }}
                    />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#d2c0ad] mb-2">
                فقرات الرسالة (كل سطر فقرة مستقلة)
              </label>
              <textarea
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] text-sm leading-relaxed focus:border-[#e2be8a]/70 focus:outline-none"
              />
            </div>

            <MediaControls
              photoUrl={photoUrl}
              onPhotoUrlChange={setPhotoUrl}
              photoCaption={photoCaption}
              onPhotoCaptionChange={setPhotoCaption}
              musicPreset={musicPreset}
              onMusicPresetChange={setMusicPreset}
              customMusicUrl={customMusicUrl}
              onCustomMusicUrlChange={setCustomMusicUrl}
              onUploadingChange={setUploadingPhoto}
              onError={setSaveError}
            />

            {saveError && <p className="text-xs text-[#ff8e8e]">{saveError}</p>}
            {saveMsg && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#e2be8a]">
                <Check className="w-4 h-4" />
                {saveMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e2be8a] text-[#17110e] text-sm font-bold hover:bg-[#ecd1a8] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
            </button>
          </form>
        )}
      </div>

      {/* Delete / Revoke Control */}
      <div className="mt-8 pt-6 border-t border-[#e2be8a]/12 flex flex-wrap items-center justify-between gap-4">
        {!confirmDelete ? (
          <>
            <p className="text-xs text-[#9c8b7b]">
              يمكنك إيقاف الرابط وحذف هذه الرسالة نهائيًا في أي وقت.
            </p>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#e09494] hover:text-[#ffb4b4] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              حذف الرسالة نهائيًا
            </button>
          </>
        ) : (
          <div className="w-full p-4 rounded-xl bg-[#341616]/75 border border-[#8f3838]/60 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#ffd5d5]">
              هل أنت متأكد من حذف الرسالة وإيقاف رابط المستلم نهائيًا؟
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-1.5 rounded-lg bg-[#a63030] text-white text-xs font-bold hover:bg-[#be3838] cursor-pointer"
              >
                {deleting ? "جاري الحذف..." : "تأكيد الحذف"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded-lg border border-[#5f3434] text-[#e7dbc7] text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
