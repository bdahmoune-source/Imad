import { useState } from "react";
import {
  ASSETS,
  THEMES,
  getFontClass,
  getSealMeta,
  type FontStyle,
  type SealColor,
  type ThemeKey,
} from "@/src/types";

interface EnvelopeSealProps {
  recipientName: string;
  senderName?: string;
  theme: ThemeKey;
  fontStyle: FontStyle;
  sealColor: SealColor;
  isCracked: boolean;
  isOpen?: boolean;
  onBreakSeal?: () => void;
  size?: "hero" | "preview";
  hint?: string;
  peekText?: string;
}

const SHARDS = [
  { tx: "-86px", ty: "-54px", rot: "-48deg", w: 22, h: 16, r: "45% 55% 60% 40%" },
  { tx: "78px", ty: "-68px", rot: "64deg", w: 24, h: 14, r: "55% 45% 40% 60%" },
  { tx: "-102px", ty: "22px", rot: "-92deg", w: 18, h: 20, r: "60% 40% 50% 50%" },
  { tx: "96px", ty: "30px", rot: "82deg", w: 20, h: 18, r: "40% 60% 55% 45%" },
  { tx: "-48px", ty: "82px", rot: "-38deg", w: 16, h: 16, r: "50% 50% 40% 60%" },
  { tx: "46px", ty: "76px", rot: "52deg", w: 18, h: 12, r: "65% 35% 50% 50%" },
  { tx: "-12px", ty: "-96px", rot: "-18deg", w: 14, h: 18, r: "42% 58% 48% 52%" },
  { tx: "18px", ty: "96px", rot: "32deg", w: 15, h: 14, r: "52% 48% 62% 38%" },
];

export function EnvelopeSeal({
  recipientName,
  senderName,
  theme,
  fontStyle,
  sealColor,
  isCracked,
  isOpen = false,
  onBreakSeal,
  size = "hero",
  hint = "المس الختم لفتح الرسالة",
  peekText,
}: EnvelopeSealProps) {
  const [imgError, setImgError] = useState(false);
  const themeMeta = THEMES[theme];
  const sealMeta = getSealMeta(sealColor);
  const fontClass = getFontClass(fontStyle);

  const isHero = size === "hero";
  const displayName = recipientName.trim() || "صديق عزيز";

  return (
    <div className="w-full flex flex-col items-center">
      <div
        className={`envelope-stage relative w-full ${
          isHero ? "max-w-[540px]" : "max-w-[480px]"
        } ${!isCracked && isHero ? "envelope-idle" : ""}`}
      >
        {/* Envelope Aspect Ratio Container */}
        <div
          className="envelope-body relative w-full aspect-[1.48/1] rounded-[6px] overflow-visible"
          style={{
            backgroundColor: themeMeta.envelopeBody,
            border: `1px solid ${themeMeta.envelopeEdge}`,
          }}
        >
          {/* Inner dark liner visible when flap opens */}
          <div
            className="absolute inset-0 rounded-[5px] overflow-hidden"
            style={{ backgroundColor: themeMeta.envelopeLiner }}
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, rgba(226,190,138,0.22) 0px, rgba(226,190,138,0.22) 1px, transparent 1px, transparent 14px)",
              }}
            />
          </div>

          {/* Rising Archival Parchment Sheet Inside Envelope */}
          <div
            className={`envelope-letter-peek absolute left-[6%] right-[6%] top-[10%] bottom-[8%] rounded-[4px] overflow-hidden z-10 ${
              isOpen ? "rising" : ""
            }`}
            style={{
              backgroundColor: "#f4ecdf",
              boxShadow: "0 8px 28px rgba(0, 0, 0, 0.35)",
              border: "1px solid rgba(107, 88, 75, 0.25)",
            }}
          >
            <div className="h-full w-full p-5 sm:p-6 flex flex-col items-center justify-start text-center text-[#241a15]">
              <span className="text-[11px] tracking-wide text-[#6b584b]">
                {themeMeta.label}
              </span>
              <div
                className="w-10 h-px my-2.5"
                style={{ backgroundColor: themeMeta.paperRule }}
              />
              <p
                className={`${fontClass} text-sm sm:text-base leading-relaxed line-clamp-3 opacity-85`}
              >
                {peekText || "كلمات محفوظة لك بعناية داخل هذا الظرف المختوم..."}
              </p>
            </div>
          </div>

          {/* Left Folded Flap */}
          <div
            className="envelope-side-left absolute inset-0 z-15 pointer-events-none"
            style={{
              background: `linear-gradient(110deg, ${themeMeta.envelopeTop} 0%, ${themeMeta.envelopeBody} 100%)`,
              boxShadow: "inset -1px 0 0 rgba(255,255,255,0.04)",
            }}
          />

          {/* Right Folded Flap */}
          <div
            className="envelope-side-right absolute inset-0 z-15 pointer-events-none"
            style={{
              background: `linear-gradient(250deg, ${themeMeta.envelopeTop} 0%, ${themeMeta.envelopeBody} 100%)`,
              boxShadow: "inset 1px 0 0 rgba(255,255,255,0.04)",
            }}
          />

          {/* Bottom Folded Flap */}
          <div
            className="envelope-bottom-flap absolute inset-0 z-16 pointer-events-none"
            style={{
              background: `linear-gradient(180deg, ${themeMeta.envelopeTop} 0%, ${themeMeta.envelopeBody} 88%)`,
              borderBottom: `1px solid ${themeMeta.envelopeEdge}`,
            }}
          />

          {/* Recipient Calligraphy Label on Bottom Flap */}
          <div className="absolute inset-x-0 bottom-[10%] z-18 flex flex-col items-center text-center px-6 pointer-events-none">
            <span className="text-[11px] sm:text-xs text-[#cbb8a4]/85 tracking-wide mb-0.5">
              إلى
            </span>
            <p
              className={`${fontClass} ${
                isHero ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
              } font-bold text-[#f7efe3] leading-snug max-w-full truncate`}
              style={{ textShadow: "0 2px 10px rgba(0,0,0,0.5)" }}
            >
              {displayName}
            </p>
            {senderName?.trim() ? (
              <span className="mt-1 text-[11px] text-[#cbb8a4]/75 truncate max-w-[80%]">
                من {senderName.trim()}
              </span>
            ) : null}
          </div>

          {/* Subtle Top Seam Border Hairline */}
          <div
            className="absolute inset-0 rounded-[5px] pointer-events-none z-19"
            style={{
              boxShadow: `inset 0 0 0 1px ${themeMeta.envelopeEdge}`,
            }}
          />

          {/* Top Triangular Hinged Flap */}
          <div className={`envelope-flap ${isOpen ? "open" : ""}`}>
            <div
              className="envelope-flap-shape absolute inset-0"
              style={{
                background: `linear-gradient(180deg, ${themeMeta.envelopeTop} 0%, #1c1512 100%)`,
                boxShadow: "0 14px 28px rgba(0,0,0,0.42)",
              }}
            />
            <div
              className="envelope-flap-shape absolute inset-[1px] opacity-25 pointer-events-none"
              style={{
                background:
                  "linear-gradient(180deg, rgba(226,190,138,0.28) 0%, transparent 55%)",
              }}
            />
          </div>

          {/* Center Interactive Wax Seal */}
          <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-30">
            {/* Shockwave Ring on Crack */}
            {isCracked && (
              <span
                className="wax-crack-ring absolute -inset-2 rounded-full pointer-events-none"
                style={{ border: `2px solid ${sealMeta.swatch}` }}
              />
            )}

            {/* Flying Wax Shard Particles */}
            {isCracked &&
              SHARDS.map((s, idx) => (
                <span
                  key={idx}
                  className="wax-shard"
                  style={
                    {
                      left: "50%",
                      top: "50%",
                      width: `${s.w}px`,
                      height: `${s.h}px`,
                      borderRadius: s.r,
                      marginLeft: `-${s.w / 2}px`,
                      marginTop: `-${s.h / 2}px`,
                      backgroundColor: sealMeta.shardColor,
                      boxShadow: "inset 0 1px 2px rgba(255,255,255,0.22)",
                      "--tx": s.tx,
                      "--ty": s.ty,
                      "--rot": s.rot,
                    } as React.CSSProperties
                  }
                />
              ))}

            <button
              type="button"
              onClick={onBreakSeal}
              disabled={!onBreakSeal || isCracked}
              aria-label="اكسر الختم الشمعي لفتح الرسالة"
              className={`group relative ${
                isHero ? "w-24 h-24 sm:w-[116px] sm:h-[116px]" : "w-20 h-20 sm:w-[92px] sm:h-[92px]"
              } rounded-full overflow-hidden focus-visible:ring-2 focus-visible:ring-[#e2be8a] focus-visible:ring-offset-4 focus-visible:ring-offset-[#140f0c] transition-all duration-300 ${
                isCracked
                  ? "opacity-0 scale-125 pointer-events-none"
                  : onBreakSeal
                  ? "cursor-pointer hover:scale-[1.06] active:scale-[0.96]"
                  : "cursor-default"
              }`}
              style={{
                boxShadow:
                  "0 12px 28px rgba(0,0,0,0.65), 0 0 0 2px rgba(226,190,138,0.16)",
                backgroundColor: sealMeta.swatch,
              }}
            >
              {!imgError ? (
                <img
                  src={ASSETS.waxSeal}
                  alt="ختم شمعي"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover scale-[1.24]"
                  style={{ filter: sealMeta.filter }}
                />
              ) : (
                <div
                  className="w-full h-full grid place-items-center text-[#f4ecdf] text-xs font-bold"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${sealMeta.swatch}, #2a0c0c)`,
                  }}
                >
                  مِرسَال
                </div>
              )}
              <span className="absolute inset-0 rounded-full bg-gradient-to-t from-black/25 via-transparent to-white/10 pointer-events-none" />
            </button>
          </div>
        </div>
      </div>

      {hint && !isCracked && (
        <div className="mt-8 flex items-center gap-2 text-sm text-[#cfc0b0] select-none">
          <span>{hint}</span>
        </div>
      )}
    </div>
  );
}
