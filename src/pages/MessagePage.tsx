import { useEffect, useRef, useState } from "react";
import { RotateCcw, Send, Check, Volume2, VolumeX, Film } from "lucide-react";
import { EnvelopeSeal } from "@/src/components/EnvelopeSeal";
import { ParchmentLetter } from "@/src/components/ParchmentLetter";
import { CinemaScene } from "@/src/components/CinemaScene";
import {
  playWaxCrackSound,
  startAmbientPreset,
  type AmbientController,
} from "@/src/utils/audio";
import {
  THEMES,
  formatArabicDate,
  getMusicLabel,
  type EnvelopeMeta,
  type MessagePayload,
} from "@/src/types";

interface MessagePageProps {
  messageId: string;
}

export function MessagePage({ messageId }: MessagePageProps) {
  const [meta, setMeta] = useState<EnvelopeMeta | null>(null);
  const [msg, setMsg] = useState<MessagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cracked, setCracked] = useState(false);
  const [flapOpen, setFlapOpen] = useState(false);
  const [showLetter, setShowLetter] = useState(false);
  const [shownCount, setShownCount] = useState(0);
  const [showCinema, setShowCinema] = useState(false);

  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const [reply, setReply] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [replySent, setReplySent] = useState(false);
  const [replyError, setReplyError] = useState("");

  const timersRef = useRef<number[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const ambientRef = useRef<AmbientController | null>(null);
  const cinemaRef = useRef<HTMLDivElement | null>(null);

  function clearRevealTimers() {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }

  function stopAllMusic() {
    if (fadeTimerRef.current) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (ambientRef.current) {
      ambientRef.current.stop();
      ambientRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  }

  function startMusic(musicUrl?: string | null, targetVolume = 0.42) {
    if (!musicUrl || muted) return;

    if (musicUrl.startsWith("preset:")) {
      if (ambientRef.current) {
        ambientRef.current.setVolume(Math.min(0.35, targetVolume));
        setIsPlaying(true);
        return;
      }
      const ctrl = startAmbientPreset(musicUrl, Math.min(0.3, targetVolume));
      if (ctrl) {
        ambientRef.current = ctrl;
        setIsPlaying(true);
      }
      return;
    }

    const el = audioRef.current;
    if (!el) return;
    el.volume = 0;
    el.play()
      .then(() => {
        setIsPlaying(true);
        if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = window.setInterval(() => {
          if (!audioRef.current) return;
          const next = Math.min(targetVolume, audioRef.current.volume + 0.05);
          audioRef.current.volume = next;
          if (next >= targetVolume && fadeTimerRef.current) {
            window.clearInterval(fadeTimerRef.current);
            fadeTimerRef.current = null;
          }
        }, 180);
      })
      .catch(() => setIsPlaying(false));
  }

  function toggleAudio() {
    const activeUrl = msg?.musicUrl ?? meta?.musicUrl;
    if (!activeUrl) return;

    if (isPlaying) {
      stopAllMusic();
      return;
    }

    setMuted(false);
    if (activeUrl.startsWith("preset:")) {
      const ctrl = startAmbientPreset(activeUrl, 0.28);
      if (ctrl) {
        ambientRef.current = ctrl;
        setIsPlaying(true);
      }
      return;
    }

    const el = audioRef.current;
    if (!el) return;
    el.volume = 0;
    el.play()
      .then(() => {
        setIsPlaying(true);
        if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = window.setInterval(() => {
          if (!audioRef.current) return;
          const next = Math.min(0.45, audioRef.current.volume + 0.05);
          audioRef.current.volume = next;
          if (next >= 0.45 && fadeTimerRef.current) {
            window.clearInterval(fadeTimerRef.current);
            fadeTimerRef.current = null;
          }
        }, 180);
      })
      .catch(() => setIsPlaying(false));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetch(`/api/messages/${encodeURIComponent(messageId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("not_found");
        return (await res.json()) as EnvelopeMeta;
      })
      .then((data) => {
        if (!active) return;
        setMeta(data);
        if (data.replyText) {
          setReply(data.replyText);
          setReplySent(true);
        }
      })
      .catch(() => {
        if (active) setError("تعذر العثور على هذه الرسالة.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      clearRevealTimers();
      stopAllMusic();
    };
  }, [messageId]);

  function startInkReveal(paragraphs: string[]) {
    clearRevealTimers();
    setShownCount(0);
    paragraphs.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setShownCount((prev) => Math.max(prev, idx + 1));
      }, 320 + idx * 850);
      timersRef.current.push(id);
    });
  }

  async function handleBreakSeal() {
    if (!meta || cracked || meta.isExpired) return;
    if (!muted) playWaxCrackSound();

    setCracked(true);
    timersRef.current.push(window.setTimeout(() => setFlapOpen(true), 240));

    try {
      const res = await fetch(`/api/messages/${encodeURIComponent(messageId)}/open`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("open_failed");
      const opened = (await res.json()) as MessagePayload;
      setMsg(opened);
      if (opened.replyText) {
        setReply(opened.replyText);
        setReplySent(true);
      }

      if (opened.musicUrl && !muted) {
        startMusic(opened.musicUrl, 0.42);
      }

      timersRef.current.push(
        window.setTimeout(() => {
          setShowLetter(true);
          startInkReveal(opened.paragraphs);
        }, 1100)
      );
    } catch {
      setError("تعذر فتح الرسالة الآن. حاول إعادة تحميل الصفحة.");
      setCracked(false);
      setFlapOpen(false);
    }
  }

  function handleRevealAll() {
    if (!msg) return;
    clearRevealTimers();
    setShownCount(msg.paragraphs.length);
  }

  function handleReplay() {
    if (!msg) return;
    startInkReveal(msg.paragraphs);
  }

  function handleOpenCinema() {
    setShowCinema(true);
    if (msg?.musicUrl && !isPlaying && !muted) {
      startMusic(msg.musicUrl, 0.48);
    } else if (ambientRef.current) {
      ambientRef.current.setVolume(0.32);
    }
    setTimeout(() => {
      cinemaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    setReplyError("");
    if (!msg || !reply.trim()) return;

    setReplyLoading(true);
    try {
      const res = await fetch(`/api/messages/${encodeURIComponent(msg.id)}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: reply.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReplyError(data?.error || "تعذر إرسال الرد.");
        return;
      }
      setReplySent(true);
    } catch {
      setReplyError("حدث خطأ أثناء إرسال الرد. حاول مجددًا.");
    } finally {
      setReplyLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="relative z-10 min-h-[75vh] flex flex-col items-center justify-center px-6">
        <p className="font-amiri text-2xl text-[#e7dbc7]">جاري تحضير الظرف...</p>
      </div>
    );
  }

  if (error || !meta) {
    return (
      <div className="relative z-10 min-h-[75vh] flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-[#1a1310]/92 border border-[#3a2c25] p-8 text-center">
          <h1 className="font-amiri text-3xl font-bold text-[#f7efe3]">
            الرسالة غير موجودة
          </h1>
          <p className="mt-3 text-sm text-[#c4b3a1] leading-relaxed">
            ربما تم حذف هذا الرابط أو أن العنوان غير صحيح.
          </p>
        </div>
      </div>
    );
  }

  if (meta.isExpired) {
    return (
      <div className="relative z-10 min-h-[75vh] flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-[#1a1310]/92 border border-[#3a2c25] p-8 text-center">
          <h1 className="font-amiri text-3xl font-bold text-[#f7efe3]">
            انتهت صلاحية الرسالة
          </h1>
          <p className="mt-3 text-sm text-[#c4b3a1] leading-relaxed">
            تعيش كل رسالة مختومة لمدة 90 يومًا فقط، وقد انتهت مدتها في{" "}
            {formatArabicDate(meta.expiresAt)}.
          </p>
        </div>
      </div>
    );
  }

  const activeMusicUrl = msg?.musicUrl ?? meta.musicUrl;
  const isCustomMp3 = Boolean(activeMusicUrl && !activeMusicUrl.startsWith("preset:"));

  return (
    <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-24">
      {isCustomMp3 && (
        <audio ref={audioRef} src={activeMusicUrl!} loop preload="none" />
      )}

      {/* Top Ambient Metadata / Audio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <p className="text-xs text-[#cbb8a4]">
          {THEMES[meta.theme].label} · متاحة حتى {formatArabicDate(meta.expiresAt)}
        </p>

        {cracked && activeMusicUrl ? (
          <button
            type="button"
            onClick={toggleAudio}
            className="inline-flex items-center gap-2 text-xs text-[#e2be8a] hover:text-[#f7efe3] transition-colors cursor-pointer px-3.5 py-1.5 rounded-lg border border-[#e2be8a]/35 bg-[#1b130f]/85"
          >
            {isPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{getMusicLabel(activeMusicUrl)}</span>
            <span aria-hidden="true">·</span>
            <span>{isPlaying ? "إيقاف" : "تشغيل"}</span>
          </button>
        ) : !showLetter ? (
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
            className="inline-flex items-center gap-1.5 text-xs text-[#cbb8a4] hover:text-[#f7efe3] transition-colors cursor-pointer px-2.5 py-1.5 rounded-lg border border-[#3a2c25]/80 bg-[#16100d]/60"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {muted ? "الصوت مكتوم" : "الصوت مفعّل"}
          </button>
        ) : null}
      </div>

      {!showLetter ? (
        <div className="min-h-[60vh] flex flex-col items-center justify-center py-8">
          <EnvelopeSeal
            recipientName={meta.recipientName}
            senderName={meta.senderName}
            theme={meta.theme}
            fontStyle={meta.fontStyle}
            sealColor={meta.sealColor}
            isCracked={cracked}
            isOpen={flapOpen}
            onBreakSeal={handleBreakSeal}
            size="hero"
            hint="المس الختم الشمعي لكسره وفتح الرسالة"
          />
        </div>
      ) : msg ? (
        <div className="space-y-8">
          <ParchmentLetter
            recipientName={msg.recipientName}
            senderName={msg.senderName}
            theme={msg.theme}
            fontStyle={msg.fontStyle}
            paragraphs={msg.paragraphs}
            shownCount={shownCount}
            expiresAt={msg.expiresAt}
            createdAt={msg.createdAt}
          >
            {/* Cinematic Scene Reveal CTA inside Parchment once ink completes */}
            {shownCount >= msg.paragraphs.length && msg.photoUrl && !showCinema && (
              <div className="soft-fade mt-10 pt-6 border-t border-[#6b584b]/20 text-center">
                <button
                  type="button"
                  onClick={handleOpenCinema}
                  className="font-cairo w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-l from-[#2b1c15] to-[#1a120e] border border-[#cfa365]/65 text-[#f7e1bf] text-sm font-bold hover:scale-[1.02] transition-transform cursor-pointer shadow-lg"
                >
                  <Film className="w-4 h-4 text-[#e2be8a]" />
                  افتح المشهد السينمائي
                </button>
              </div>
            )}

            {/* Reply Form Appears Once Ink Finishes */}
            {shownCount >= msg.paragraphs.length && !msg.photoUrl && (
              <ReplyBlock
                reply={reply}
                replyLoading={replyLoading}
                replySent={replySent}
                replyError={replyError}
                onReplyChange={(val) => {
                  setReply(val);
                  setReplySent(false);
                  setReplyError("");
                }}
                onSubmit={handleReply}
              />
            )}
          </ParchmentLetter>

          {/* Cinematic Portrait Reveal Stage */}
          {showCinema && msg.photoUrl && (
            <div ref={cinemaRef} className="space-y-8">
              <CinemaScene
                photoUrl={msg.photoUrl}
                caption={msg.photoCaption}
                recipientName={msg.recipientName}
                fontStyle={msg.fontStyle}
              />

              {/* Reply Card below cinema reveal */}
              <div className="max-w-[680px] mx-auto rounded-2xl bg-[#f4ecdf] text-[#201813] p-7 sm:p-10 shadow-2xl">
                <ReplyBlock
                  reply={reply}
                  replyLoading={replyLoading}
                  replySent={replySent}
                  replyError={replyError}
                  onReplyChange={(val) => {
                    setReply(val);
                    setReplySent(false);
                    setReplyError("");
                  }}
                  onSubmit={handleReply}
                  standalone
                />
              </div>
            </div>
          )}

          {/* Subtle Reading Controls Underneath Paper */}
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-[#cbb8a4]">
            {shownCount < msg.paragraphs.length ? (
              <button
                type="button"
                onClick={handleRevealAll}
                className="hover:text-[#f7efe3] underline underline-offset-4 cursor-pointer"
              >
                إظهار كل السطور فورًا
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 hover:text-[#f7efe3] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                إعادة ظهور الحبر
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface ReplyBlockProps {
  reply: string;
  replyLoading: boolean;
  replySent: boolean;
  replyError: string;
  onReplyChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  standalone?: boolean;
}

function ReplyBlock({
  reply,
  replyLoading,
  replySent,
  replyError,
  onReplyChange,
  onSubmit,
  standalone = false,
}: ReplyBlockProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={
        standalone ? "soft-fade" : "soft-fade mt-12 pt-8 border-t border-[#6b584b]/25"
      }
    >
      <label
        htmlFor="recipient-reply"
        className="block font-cairo text-sm font-bold text-[#2b2019] mb-1"
      >
        اكتب ردًا قصيرًا يصل إلى المرسل
      </label>
      <p className="font-cairo text-xs text-[#6f5d50] mb-3">
        سيظهر ردك مباشرة داخل صفحة التتبع الخاصة بمن أرسل لك هذه الرسالة.
      </p>
      <textarea
        id="recipient-reply"
        rows={3}
        maxLength={1000}
        value={reply}
        onChange={(e) => onReplyChange(e.target.value)}
        placeholder="كلمة منك تترك أثرًا جميلًا..."
        className="font-cairo w-full px-4 py-3 rounded-xl bg-[#fbf7f0] border border-[#b9a58c] text-[#1f1713] placeholder:text-[#8f7b6a] text-sm focus:border-[#7c2d26] focus:outline-none transition-colors"
      />
      {replyError && (
        <p className="font-cairo mt-2 text-xs text-[#8f2323]">{replyError}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="submit"
          disabled={replyLoading || !reply.trim()}
          className="font-cairo inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#241914] text-[#f7efe3] text-sm font-semibold hover:bg-[#3a2a22] disabled:opacity-55 transition-colors cursor-pointer"
        >
          {replySent ? (
            <>
              <Check className="w-4 h-4 text-[#e2be8a]" />
              تم حفظ ردك
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              {replyLoading ? "جاري الإرسال..." : "إرسال الرد"}
            </>
          )}
        </button>
        <span className="font-cairo text-xs text-[#7c6a5c] tabular-nums">
          {reply.length} / 1000
        </span>
      </div>
    </form>
  );
}
