import { useRef, useState } from "react";
import { Upload, X, Volume2, Square } from "lucide-react";
import { MUSIC_PRESETS } from "@/src/types";
import {
  fileToDataUrl,
  startAmbientPreset,
  type AmbientController,
} from "@/src/utils/audio";

interface MediaControlsProps {
  photoUrl: string;
  onPhotoUrlChange: (url: string) => void;
  photoCaption: string;
  onPhotoCaptionChange: (caption: string) => void;
  musicPreset: string;
  onMusicPresetChange: (preset: string) => void;
  customMusicUrl: string;
  onCustomMusicUrlChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  onError?: (msg: string) => void;
}

export function MediaControls({
  photoUrl,
  onPhotoUrlChange,
  photoCaption,
  onPhotoCaptionChange,
  musicPreset,
  onMusicPresetChange,
  customMusicUrl,
  onCustomMusicUrlChange,
  onUploadingChange,
  onError,
}: MediaControlsProps) {
  const [uploading, setUploading] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ambientRef = useRef<AmbientController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function stopPreviewAudio() {
    if (ambientRef.current) {
      ambientRef.current.stop();
      ambientRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPreviewPlaying(false);
  }

  function togglePreviewAudio() {
    if (previewPlaying) {
      stopPreviewAudio();
      return;
    }
    if (!musicPreset) return;

    if (musicPreset.startsWith("preset:")) {
      const ctrl = startAmbientPreset(musicPreset, 0.25);
      if (ctrl) {
        ambientRef.current = ctrl;
        setPreviewPlaying(true);
      }
      return;
    }

    if (musicPreset === "CUSTOM" && customMusicUrl.trim()) {
      if (!audioRef.current) {
        audioRef.current = new Audio(customMusicUrl.trim());
      } else {
        audioRef.current.src = customMusicUrl.trim();
      }
      audioRef.current.volume = 0.4;
      audioRef.current
        .play()
        .then(() => setPreviewPlaying(true))
        .catch(() => {
          onError?.("تعذر تشغيل ملف الصوت من هذا الرابط. تأكد أنه رابط مباشر لملف mp3.");
          setPreviewPlaying(false);
        });
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      onError?.("حجم الصورة يتجاوز الحد المسموح (8 ميجابايت).");
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    onError?.("");
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch("/api/upload-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data.photoUrl) {
        onError?.(data?.error || "تعذر رفع الصورة.");
        return;
      }
      onPhotoUrlChange(data.photoUrl);
    } catch {
      onError?.("تعذر رفع الصورة. حاول مرة أخرى.");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const canPreviewAudio =
    Boolean(musicPreset) && (musicPreset !== "CUSTOM" || Boolean(customMusicUrl.trim()));

  return (
    <div className="space-y-5 pt-5 border-t border-[#e2be8a]/12">
      <div>
        <h3 className="text-sm font-semibold text-[#e2be8a]">
          المشهد السينمائي والموسيقى (اختياري)
        </h3>
        <p className="mt-1 text-xs text-[#a89583] leading-relaxed">
          أضف صورة تبقى في الذاكرة وكلمة أخيرة مع موسيقى هادئة تظهر بعد اكتمال حبر الرسالة.
        </p>
      </div>

      {/* Photo Upload + URL */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#4a392e] text-xs font-medium text-[#f4ecdf] hover:border-[#e2be8a]/65 transition-colors cursor-pointer disabled:opacity-55 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? "جاري رفع الصورة..." : "رفع صورة من جهازك"}
          </button>

          {photoUrl && (
            <button
              type="button"
              onClick={() => onPhotoUrlChange("")}
              className="inline-flex items-center gap-1 text-xs text-[#e09494] hover:text-[#ffbaba] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              إزالة الصورة
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="cinema-photo-url"
            className="block text-xs text-[#c7b6a4] mb-1.5"
          >
            أو ألصق رابط صورة مباشر
          </label>
          <input
            id="cinema-photo-url"
            type="url"
            dir="ltr"
            value={photoUrl}
            onChange={(e) => onPhotoUrlChange(e.target.value)}
            placeholder="https://example.com/photo.jpg"
            className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] placeholder:text-[#7e6d60] text-xs text-left focus:border-[#e2be8a]/70 focus:outline-none transition-colors"
          />
        </div>

        {photoUrl && (
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#120d0b] border border-[#332620]">
            <img
              src={photoUrl}
              alt="معاينة مصغرة"
              referrerPolicy="no-referrer"
              className="w-12 h-14 object-cover rounded-lg border border-[#e2be8a]/25 shrink-0"
            />
            <span className="text-xs text-[#cbb8a4] truncate">
              تم إرفاق صورة للمشهد السينمائي
            </span>
          </div>
        )}
      </div>

      {/* Photo Caption */}
      <div>
        <label
          htmlFor="cinema-caption"
          className="block text-xs font-medium text-[#d2c0ad] mb-1.5"
        >
          كلمة ختامية تظهر مع الصورة
        </label>
        <textarea
          id="cinema-caption"
          rows={2}
          maxLength={400}
          value={photoCaption}
          onChange={(e) => onPhotoCaptionChange(e.target.value)}
          placeholder="كلمة أخيرة تبقى في الذاكرة..."
          className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] placeholder:text-[#7e6d60] text-sm focus:border-[#e2be8a]/70 focus:outline-none transition-colors"
        />
      </div>

      {/* Music Preset Selector + Live Sample Listen */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor="music-preset"
            className="text-xs font-medium text-[#d2c0ad]"
          >
            الموسيقى الهادئة المرافقة
          </label>
          {canPreviewAudio && (
            <button
              type="button"
              onClick={togglePreviewAudio}
              className="inline-flex items-center gap-1.5 text-xs text-[#e2be8a] hover:underline cursor-pointer"
            >
              {previewPlaying ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  إيقاف التجربة
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  استمع للنغمة
                </>
              )}
            </button>
          )}
        </div>
        <select
          id="music-preset"
          value={musicPreset}
          onChange={(e) => {
            stopPreviewAudio();
            onMusicPresetChange(e.target.value);
          }}
          className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] text-sm focus:border-[#e2be8a]/70 focus:outline-none transition-colors"
        >
          {MUSIC_PRESETS.map((m) => (
            <option key={m.label} value={m.value}>
              {m.label} — {m.desc}
            </option>
          ))}
        </select>

        {musicPreset === "CUSTOM" && (
          <div className="mt-3">
            <label
              htmlFor="custom-music-url"
              className="block text-xs text-[#c7b6a4] mb-1.5"
            >
              رابط ملف صوتي مباشر (.mp3)
            </label>
            <input
              id="custom-music-url"
              type="url"
              dir="ltr"
              value={customMusicUrl}
              onChange={(e) => {
                stopPreviewAudio();
                onCustomMusicUrlChange(e.target.value);
              }}
              placeholder="https://.../calm-piano.mp3"
              className="w-full px-4 py-2.5 rounded-xl bg-[#120d0b] border border-[#3a2c25] text-[#f7efe3] placeholder:text-[#7e6d60] text-xs text-left focus:border-[#e2be8a]/70 focus:outline-none transition-colors"
            />
          </div>
        )}
      </div>
    </div>
  );
}
