import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink, Download } from "lucide-react";

interface QrShareCardProps {
  recipientUrl: string;
  editorUrl: string;
  recipientName: string;
  onNavigate: (path: string) => void;
}

export function QrShareCard({
  recipientUrl,
  editorUrl,
  recipientName,
  onNavigate,
}: QrShareCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<"recipient" | "editor" | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(recipientUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: "#1f1713",
        light: "#f4ecdf",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [recipientUrl]);

  async function copy(text: string, key: "recipient" | "editor") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback textarea copy
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  function extractPath(fullUrl: string): string {
    try {
      return new URL(fullUrl).pathname;
    } catch {
      return fullUrl;
    }
  }

  const isPrivatePreview =
    typeof window !== "undefined" && window.location.hostname.startsWith("ais-dev-");

  return (
    <div className="space-y-6">
      {isPrivatePreview && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#2d1e12]/90 border border-[#cfa365]/45 text-xs text-[#f6dec0] leading-relaxed"
        >
          أنت الآن داخل رابط المعاينة الخاص بحسابك (<span dir="ltr">ais-dev</span>)، لذلك لن يفتح هذا الرابط أو رمز QR عند الآخرين. اضغط على <strong>Publish</strong> لنشر التطبيق، ثم افتح الرابط المنشور وأنشئ الرسائل منه لتعمل عند الجميع.
        </div>
      )}

      {/* Recipient Link Block */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#130e0c] border border-[#3a2c25]">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-sm font-semibold text-[#f4ecdf]">
            رابط المستلم ({recipientName})
          </span>
          <span className="text-xs text-[#b8a594]">صالح لمدة 90 يومًا</span>
        </div>
        <p
          dir="ltr"
          className="text-xs text-[#d6c3af] bg-[#1a1411] rounded-lg px-3 py-2.5 border border-[#2d221c] break-all text-left"
        >
          {recipientUrl}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copy(recipientUrl, "recipient")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#e2be8a] text-[#17110e] text-xs font-bold hover:bg-[#ebd0a6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === "recipient" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                تم النسخ
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                نسخ رابط المستلم
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate(extractPath(recipientUrl))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#46362e] text-[#f4ecdf] text-xs font-medium hover:bg-[#231a16] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            معاينة الظرف
          </button>
        </div>
      </div>

      {/* Private Editor Link Block */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#130e0c] border border-[#3a2c25]">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-sm font-semibold text-[#e2be8a]">
            رابط المحرّر الخاص بك
          </span>
          <span className="text-xs text-[#b8a594]">لتتبّع الفتح والرد والتعديل</span>
        </div>
        <p
          dir="ltr"
          className="text-xs text-[#d6c3af] bg-[#1a1411] rounded-lg px-3 py-2.5 border border-[#2d221c] break-all text-left"
        >
          {editorUrl}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copy(editorUrl, "editor")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#5a4538] text-[#f4ecdf] text-xs font-medium hover:bg-[#241b16] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === "editor" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                تم النسخ
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                نسخ رابط المحرّر
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate(extractPath(editorUrl))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3a2c25] text-[#cbb8a4] text-xs font-medium hover:text-[#f4ecdf] hover:bg-[#201814] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            فتح صفحة التتبع
          </button>
        </div>
      </div>

      {/* Printable QR Code Card */}
      {qrDataUrl && (
        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-[#1a1411] border border-[#332620]">
          <img
            src={qrDataUrl}
            alt="رمز QR لرابط الرسالة"
            className="w-28 h-28 rounded-lg shrink-0 border border-[#d5c3a7]/30"
          />
          <div className="text-center sm:text-right flex-1">
            <h3 className="text-sm font-semibold text-[#f4ecdf]">
              رمز QR للبطاقات الورقية والهدايا
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#b8a594]">
              اطبع هذا الرمز أو أرسله كصورة ليتم مسحه بكاميرا الهاتف وفتح الظرف المختوم مباشرة.
            </p>
            <a
              href={qrDataUrl}
              download={`mirsal-${recipientName.replace(/\s+/g, "-") || "letter"}.png`}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#e2be8a] hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              تنزيل الصورة
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
