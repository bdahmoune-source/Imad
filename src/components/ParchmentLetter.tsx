import { useState } from "react";
import {
  ASSETS,
  THEMES,
  formatArabicDate,
  getFontClass,
  type FontStyle,
  type ThemeKey,
} from "@/src/types";

interface ParchmentLetterProps {
  recipientName: string;
  senderName?: string;
  theme: ThemeKey;
  fontStyle: FontStyle;
  paragraphs: string[];
  shownCount: number;
  expiresAt?: string;
  createdAt?: string;
  children?: React.ReactNode;
}

export function ParchmentLetter({
  recipientName,
  senderName,
  theme,
  fontStyle,
  paragraphs,
  shownCount,
  expiresAt,
  createdAt,
  children,
}: ParchmentLetterProps) {
  const [textureError, setTextureError] = useState(false);
  const themeMeta = THEMES[theme];
  const fontClass = getFontClass(fontStyle);

  return (
    <article className="sheet-enter parchment-surface relative w-full max-w-[680px] mx-auto rounded-[8px] overflow-hidden text-[#201813]">
      {/* Subtle cotton parchment photo texture layer */}
      {!textureError && (
        <img
          src={ASSETS.parchment}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setTextureError(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-55 mix-blend-multiply pointer-events-none"
        />
      )}

      {/* Delicate interior hairline letterpress frame */}
      <div
        className="absolute inset-3 sm:inset-5 rounded-[4px] pointer-events-none"
        style={{ border: `1px solid ${themeMeta.paperRule}` }}
      />

      <div className="relative z-10 px-8 py-10 sm:px-14 sm:py-14">
        {/* Archival Header Metadata (unboxed quiet text with separator) */}
        <header className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6f5d50] mb-8 pb-4 border-b border-[#6b584b]/20">
          <div className="flex items-center gap-2">
            <span>{themeMeta.label}</span>
            {createdAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatArabicDate(createdAt)}</span>
              </>
            )}
          </div>
          {expiresAt && (
            <span className="tabular-nums">
              متاحة حتى {formatArabicDate(expiresAt)}
            </span>
          )}
        </header>

        {/* Recipient Salutation */}
        <div className="mb-8">
          <p className="text-xs text-[#756154] mb-1">إلى</p>
          <h1
            className={`${fontClass} text-2xl sm:text-3xl font-bold leading-snug`}
            style={{ color: themeMeta.inkAccent }}
          >
            {recipientName}
          </h1>
        </div>

        {/* Ink-Revealing Paragraphs */}
        <div className={`${fontClass} space-y-6`}>
          {paragraphs.map((line, i) => (
            <p
              key={i}
              className={`ink-line ${i < shownCount ? "visible" : ""} ${
                fontStyle === "amiri"
                  ? "text-[21px] sm:text-[24px] leading-[2.15]"
                  : "text-[18px] sm:text-[20px] leading-[2.05]"
              } text-[#231914] whitespace-pre-wrap`}
            >
              {line}
            </p>
          ))}
        </div>

        {/* Optional Sender Signature */}
        {senderName?.trim() && (
          <div
            className={`ink-line ${
              shownCount >= paragraphs.length ? "visible" : ""
            } mt-10 pt-6 border-t border-[#6b584b]/18 flex flex-col items-end`}
          >
            <span className="text-xs text-[#756154] mb-1">مع خالص التقدير</span>
            <p
              className={`${fontClass} text-xl sm:text-2xl font-bold`}
              style={{ color: themeMeta.inkAccent }}
            >
              {senderName.trim()}
            </p>
          </div>
        )}

        {/* Slot for reply form or controls */}
        {children}
      </div>
    </article>
  );
}
