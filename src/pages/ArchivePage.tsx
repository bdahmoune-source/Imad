import { useEffect, useState } from "react";
import { ExternalLink, Trash2, PenLine } from "lucide-react";
import { loadSavedLetters, removeSavedLetter } from "@/src/utils/archive";
import {
  THEMES,
  formatArabicDate,
  getSealMeta,
  type EditorStatus,
  type SavedLetterLink,
} from "@/src/types";

interface ArchivePageProps {
  onNavigate: (path: string) => void;
}

interface HydratedLetter {
  saved: SavedLetterLink;
  live: EditorStatus | null;
}

export function ArchivePage({ onNavigate }: ArchivePageProps) {
  const [items, setItems] = useState<HydratedLetter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = loadSavedLetters();
    if (saved.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }

    let active = true;
    Promise.all(
      saved.map(async (entry) => {
        try {
          const res = await fetch(`/api/editor/${encodeURIComponent(entry.editToken)}`);
          if (!res.ok) return { saved: entry, live: null };
          const live = (await res.json()) as EditorStatus;
          return { saved: entry, live };
        } catch {
          return { saved: entry, live: null };
        }
      })
    )
      .then((results) => {
        if (active) setItems(results);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleRemoveFromList(editToken: string) {
    removeSavedLetter(editToken);
    setItems((prev) => prev.filter((x) => x.saved.editToken !== editToken));
  }

  return (
    <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs text-[#cbb8a4] mb-2">
            الرسائل المحفوظة على هذا المتصفح
          </p>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#f7efe3]">
            رسائلي المختومة
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#e2be8a] text-[#17110e] text-xs font-bold hover:bg-[#ecd1a8] transition-colors cursor-pointer"
        >
          <PenLine className="w-3.5 h-3.5" />
          رسالة جديدة
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#cbb8a4]">جاري جلب حالة رسائلك...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-[#1a1310]/85 border border-dashed border-[#3a2c25] p-12 text-center">
          <h2 className="font-amiri text-2xl font-bold text-[#f7efe3]">
            لا توجد رسائل محفوظة بعد
          </h2>
          <p className="mt-2 text-sm text-[#b8a594] max-w-md mx-auto leading-relaxed">
            عندما تنشئ رسالة جديدة من هذا المتصفح، سيُحفظ رابط تتبعها تلقائيًا هنا لتعود إليه بسهولة.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="mt-6 px-5 py-2.5 rounded-xl bg-[#e2be8a] text-[#17110e] text-sm font-bold hover:bg-[#ecd1a8] transition-colors cursor-pointer"
          >
            ابدأ أول رسالة
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#e2be8a]/12 border-t border-b border-[#e2be8a]/12">
          {items.map(({ saved, live }) => {
            const seal = getSealMeta(live?.sealColor ?? saved.sealColor);
            const themeLabel = THEMES[live?.theme ?? saved.theme].label;
            const statusText = !live
              ? "غير متاحة"
              : live.isExpired
              ? "منتهية الصلاحية"
              : live.openedAt
              ? `فُتحت (${live.openCount})`
              : "مختومة لم تُفتح";

            return (
              <div
                key={saved.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full mt-2 shrink-0 border border-white/20"
                    style={{ backgroundColor: seal.swatch }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="font-amiri text-2xl font-bold text-[#f7efe3] truncate">
                      إلى {live?.recipientName ?? saved.recipientName}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#b8a594]">
                      <span>{themeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatArabicDate(saved.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`tabular-nums ${
                          live?.openedAt ? "text-[#e2be8a]" : ""
                        }`}
                      >
                        {statusText}
                      </span>
                      {live?.replyText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#e2be8a]">وصل رد</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {live && (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/editor/${saved.editToken}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#46362e] text-xs font-medium text-[#f4ecdf] hover:bg-[#241b16] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      فتح التتبع
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveFromList(saved.editToken)}
                    aria-label="إزالة من القائمة"
                    className="p-2 rounded-lg text-[#9c8b7b] hover:text-[#e6a0a0] hover:bg-[#2b1717] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
