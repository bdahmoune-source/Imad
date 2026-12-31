import { useState } from "react";
import { ImageOff } from "lucide-react";
import { getFontClass, type FontStyle } from "@/src/types";

interface CinemaSceneProps {
  photoUrl: string;
  caption?: string | null;
  recipientName: string;
  fontStyle: FontStyle;
  compact?: boolean;
}

export function CinemaScene({
  photoUrl,
  caption,
  recipientName,
  fontStyle,
  compact = false,
}: CinemaSceneProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const fontClass = getFontClass(fontStyle);

  return (
    <section
      className={`cinema-stage relative w-full mx-auto rounded-2xl overflow-hidden ${
        compact ? "p-5" : "p-6 sm:p-10 max-w-[680px]"
      }`}
    >
      {/* Subtle quiet gallery kicker */}
      <div className="flex items-center justify-between text-xs text-[#c7b39b] mb-4">
        <span>المشهد السينمائي</span>
        <span>إلى {recipientName || "صديق عزيز"}</span>
      </div>

      {/* Framed 4:5 Portrait with Ken Burns zoom */}
      <div
        className={`relative mx-auto w-full ${
          compact ? "max-w-[280px]" : "max-w-[440px]"
        } aspect-[4/5] rounded-xl overflow-hidden bg-[#120d0b]`}
        style={{
          boxShadow:
            "0 26px 64px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(226, 190, 138, 0.4)",
        }}
      >
        {!imgFailed && photoUrl ? (
          <img
            src={photoUrl}
            alt={recipientName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover block portrait-ken-burns"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-[#a6927f] p-6 text-center bg-[#18120f]">
            <ImageOff className="w-8 h-8 opacity-60" />
            <p className="text-xs leading-relaxed">
              تعذر عرض الصورة. تحقق من صحة الرابط أو ارفع صورة مباشرة من جهازك.
            </p>
          </div>
        )}

        {/* Delicate inner matte vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(16,11,9,0.18) 0%, transparent 25%, transparent 72%, rgba(16,11,9,0.52) 100%)",
          }}
        />
      </div>

      {/* Poetic Caption Beneath Frame */}
      {caption?.trim() && (
        <div className="mt-6 pt-5 border-t border-[#e2be8a]/15 text-center max-w-lg mx-auto">
          <p
            className={`${fontClass} ${
              compact ? "text-base leading-relaxed" : "text-xl sm:text-2xl leading-[1.95]"
            } text-[#f7efe3] whitespace-pre-wrap`}
          >
            {caption.trim()}
          </p>
        </div>
      )}
    </section>
  );
}
