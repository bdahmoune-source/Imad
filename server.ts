import express, { type Request, type Response } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ThemeKey = "love" | "birthday" | "gratitude" | "custom";
type FontStyle = "amiri" | "cairo" | "tajawal";
type SealColor = "crimson" | "gold" | "navy" | "emerald";

interface MessageRecord {
  id: string;
  editToken: string;
  recipientName: string;
  senderName: string;
  theme: ThemeKey;
  fontStyle: FontStyle;
  sealColor: SealColor;
  paragraphs: string[];
  photoUrl: string | null;
  photoCaption: string | null;
  musicUrl: string | null;
  replyText: string | null;
  repliedAt: string | null;
  openedAt: string | null;
  openCount: number;
  expiresAt: string;
  createdAt: string;
}

const VALID_THEMES = new Set<ThemeKey>(["love", "birthday", "gratitude", "custom"]);
const VALID_FONTS = new Set<FontStyle>(["amiri", "cairo", "tajawal"]);
const VALID_SEALS = new Set<SealColor>(["crimson", "gold", "navy", "emerald"]);
const ALLOWED_IMAGE_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const BUILTIN_MUSIC_IDS = new Set([
  "preset:piano",
  "preset:nocturne",
  "preset:strings",
]);
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8MB

const DATA_DIR = path.resolve(__dirname, "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DATA_FILE = path.join(DATA_DIR, "messages.json");

const messages = new Map<string, MessageRecord>();
const editTokenIndex = new Map<string, string>();

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function loadStore() {
  try {
    ensureDirs();
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<MessageRecord>[];
    if (Array.isArray(parsed)) {
      for (const rec of parsed) {
        if (rec && rec.id && rec.editToken) {
          const normalized: MessageRecord = {
            id: rec.id,
            editToken: rec.editToken,
            recipientName: rec.recipientName || "",
            senderName: rec.senderName || "",
            theme: validateTheme(rec.theme),
            fontStyle: validateFont(rec.fontStyle),
            sealColor: validateSeal(rec.sealColor),
            paragraphs: Array.isArray(rec.paragraphs) ? rec.paragraphs : [],
            photoUrl: rec.photoUrl ?? null,
            photoCaption: rec.photoCaption ?? null,
            musicUrl: rec.musicUrl ?? null,
            replyText: rec.replyText ?? null,
            repliedAt: rec.repliedAt ?? null,
            openedAt: rec.openedAt ?? null,
            openCount: typeof rec.openCount === "number" ? rec.openCount : 0,
            expiresAt: rec.expiresAt || new Date(Date.now() + NINETY_DAYS_MS).toISOString(),
            createdAt: rec.createdAt || new Date().toISOString(),
          };
          messages.set(normalized.id, normalized);
          editTokenIndex.set(normalized.editToken, normalized.id);
        }
      }
    }
  } catch (err) {
    console.error("Failed to load message store:", err);
  }
}

function persistStore() {
  try {
    ensureDirs();
    const tmpFile = `${DATA_FILE}.tmp`;
    const serialized = JSON.stringify(Array.from(messages.values()), null, 2);
    fs.writeFileSync(tmpFile, serialized, "utf8");
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error("Failed to persist message store:", err);
  }
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function sanitizePhotoUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 1000);
  if (!trimmed) return null;
  if (trimmed.startsWith("/uploads/")) {
    const base = path.basename(trimmed);
    return /^[a-f0-9-]+\.(jpg|png|webp|gif)$/i.test(base) ? `/uploads/${base}` : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeMusicUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 1000);
  if (!trimmed) return null;
  if (BUILTIN_MUSIC_IDS.has(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeParagraphs(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((p) => (typeof p === "string" ? p.trim().slice(0, 1200) : ""))
    .filter((p) => p.length > 0)
    .slice(0, 40);
}

function isExpired(rec: MessageRecord): boolean {
  return Date.now() > new Date(rec.expiresAt).getTime();
}

function validateTheme(value: unknown): ThemeKey {
  return VALID_THEMES.has(value as ThemeKey) ? (value as ThemeKey) : "custom";
}

function validateFont(value: unknown): FontStyle {
  return VALID_FONTS.has(value as FontStyle) ? (value as FontStyle) : "amiri";
}

function validateSeal(value: unknown): SealColor {
  return VALID_SEALS.has(value as SealColor) ? (value as SealColor) : "crimson";
}

loadStore();

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  // Serve uploaded photos safely from local disk
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      fallthrough: true,
      immutable: true,
      maxAge: "30d",
    })
  );

  // Upload a portrait photo (sent as data URL JSON for zero extra deps)
  app.post("/api/upload-photo", (req: Request, res: Response) => {
    const dataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl : "";
    const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: "صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP أو GIF." });
      return;
    }

    const mime = match[1];
    const ext = ALLOWED_IMAGE_MIME[mime];
    if (!ext) {
      res.status(400).json({ error: "صيغة الصورة غير مدعومة." });
      return;
    }

    const buffer = Buffer.from(match[2], "base64");
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
      res.status(413).json({ error: "حجم الصورة يتجاوز الحد المسموح (8 ميجابايت)." });
      return;
    }

    try {
      ensureDirs();
      const filename = `${crypto.randomUUID()}${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      res.status(201).json({ photoUrl: `/uploads/${filename}` });
    } catch (err) {
      console.error("Photo upload failed:", err);
      res.status(500).json({ error: "تعذر حفظ الصورة على الخادم." });
    }
  });

  // Create a new sealed message
  app.post("/api/messages", (req: Request, res: Response) => {
    const recipientName = sanitizeText(req.body?.recipientName, 80);
    const senderName = sanitizeText(req.body?.senderName, 80);
    const theme = validateTheme(req.body?.theme);
    const fontStyle = validateFont(req.body?.fontStyle);
    const sealColor = validateSeal(req.body?.sealColor);
    const paragraphs = sanitizeParagraphs(req.body?.paragraphs);
    const photoUrl = sanitizePhotoUrl(req.body?.photoUrl);
    const photoCaption = sanitizeText(req.body?.photoCaption, 400) || null;
    const musicUrl = sanitizeMusicUrl(req.body?.musicUrl);

    if (!recipientName || paragraphs.length === 0) {
      res.status(400).json({ error: "اكتب اسم المستلم وفقرة واحدة على الأقل." });
      return;
    }

    const now = Date.now();
    const record: MessageRecord = {
      id: crypto.randomUUID(),
      editToken: crypto.randomUUID(),
      recipientName,
      senderName,
      theme,
      fontStyle,
      sealColor,
      paragraphs,
      photoUrl,
      photoCaption,
      musicUrl,
      replyText: null,
      repliedAt: null,
      openedAt: null,
      openCount: 0,
      expiresAt: new Date(now + NINETY_DAYS_MS).toISOString(),
      createdAt: new Date(now).toISOString(),
    };

    messages.set(record.id, record);
    editTokenIndex.set(record.editToken, record.id);
    persistStore();

    res.status(201).json({
      id: record.id,
      editToken: record.editToken,
      recipientName: record.recipientName,
      theme: record.theme,
      fontStyle: record.fontStyle,
      sealColor: record.sealColor,
      hasPhoto: Boolean(record.photoUrl),
      hasMusic: Boolean(record.musicUrl),
      expiresAt: record.expiresAt,
      createdAt: record.createdAt,
    });
  });

  // Get sealed envelope metadata without exposing letter text or incrementing open count
  app.get("/api/messages/:id", (req: Request, res: Response) => {
    const rec = messages.get(String(req.params.id));
    if (!rec) {
      res.status(404).json({ error: "الرسالة غير موجودة." });
      return;
    }

    res.json({
      id: rec.id,
      recipientName: rec.recipientName,
      senderName: rec.senderName,
      theme: rec.theme,
      fontStyle: rec.fontStyle,
      sealColor: rec.sealColor,
      paragraphCount: rec.paragraphs.length,
      hasPhoto: Boolean(rec.photoUrl),
      hasMusic: Boolean(rec.musicUrl),
      musicUrl: rec.musicUrl,
      replyText: rec.replyText,
      repliedAt: rec.repliedAt,
      expiresAt: rec.expiresAt,
      isExpired: isExpired(rec),
      createdAt: rec.createdAt,
    });
  });

  // Break the wax seal: increments open count and returns the full letter + cinema media
  app.post("/api/messages/:id/open", (req: Request, res: Response) => {
    const rec = messages.get(String(req.params.id));
    if (!rec) {
      res.status(404).json({ error: "الرسالة غير موجودة." });
      return;
    }

    if (isExpired(rec)) {
      res.json({
        id: rec.id,
        recipientName: rec.recipientName,
        theme: rec.theme,
        fontStyle: rec.fontStyle,
        sealColor: rec.sealColor,
        paragraphs: [],
        photoUrl: null,
        photoCaption: null,
        musicUrl: null,
        replyText: rec.replyText,
        repliedAt: rec.repliedAt,
        expiresAt: rec.expiresAt,
        isExpired: true,
        openedAt: rec.openedAt,
        openCount: rec.openCount,
      });
      return;
    }

    if (!rec.openedAt) {
      rec.openedAt = new Date().toISOString();
    }
    rec.openCount += 1;
    persistStore();

    res.json({
      id: rec.id,
      recipientName: rec.recipientName,
      senderName: rec.senderName,
      theme: rec.theme,
      fontStyle: rec.fontStyle,
      sealColor: rec.sealColor,
      paragraphs: rec.paragraphs,
      photoUrl: rec.photoUrl,
      photoCaption: rec.photoCaption,
      musicUrl: rec.musicUrl,
      replyText: rec.replyText,
      repliedAt: rec.repliedAt,
      expiresAt: rec.expiresAt,
      isExpired: false,
      openedAt: rec.openedAt,
      openCount: rec.openCount,
      createdAt: rec.createdAt,
    });
  });

  // Submit or update recipient reply
  app.post("/api/messages/:id/reply", (req: Request, res: Response) => {
    const rec = messages.get(String(req.params.id));
    if (!rec) {
      res.status(404).json({ error: "الرسالة غير موجودة." });
      return;
    }
    if (isExpired(rec)) {
      res.status(410).json({ error: "انتهت صلاحية الرسالة." });
      return;
    }

    const reply = sanitizeText(req.body?.reply, 1000);
    if (!reply) {
      res.status(400).json({ error: "اكتب ردًا قبل الإرسال." });
      return;
    }

    rec.replyText = reply;
    rec.repliedAt = new Date().toISOString();
    persistStore();

    res.json({
      ok: true,
      replyText: rec.replyText,
      repliedAt: rec.repliedAt,
    });
  });

  // Private editor view: tracking status, reply, cinema media, and editable contents
  app.get("/api/editor/:editToken", (req: Request, res: Response) => {
    const id = editTokenIndex.get(String(req.params.editToken));
    const rec = id ? messages.get(id) : undefined;
    if (!rec) {
      res.status(404).json({ error: "رابط المحرّر غير صالح." });
      return;
    }

    res.json({
      id: rec.id,
      editToken: rec.editToken,
      recipientName: rec.recipientName,
      senderName: rec.senderName,
      theme: rec.theme,
      fontStyle: rec.fontStyle,
      sealColor: rec.sealColor,
      paragraphs: rec.paragraphs,
      photoUrl: rec.photoUrl,
      photoCaption: rec.photoCaption,
      musicUrl: rec.musicUrl,
      openedAt: rec.openedAt,
      openCount: rec.openCount,
      replyText: rec.replyText,
      repliedAt: rec.repliedAt,
      expiresAt: rec.expiresAt,
      isExpired: isExpired(rec),
      createdAt: rec.createdAt,
    });
  });

  // Update letter content and cinema media from private editor link
  app.patch("/api/editor/:editToken", (req: Request, res: Response) => {
    const id = editTokenIndex.get(String(req.params.editToken));
    const rec = id ? messages.get(id) : undefined;
    if (!rec) {
      res.status(404).json({ error: "رابط المحرّر غير صالح." });
      return;
    }
    if (isExpired(rec)) {
      res.status(410).json({ error: "لا يمكن تعديل رسالة منتهية الصلاحية." });
      return;
    }

    const recipientName =
      req.body?.recipientName !== undefined
        ? sanitizeText(req.body.recipientName, 80)
        : rec.recipientName;
    const senderName =
      req.body?.senderName !== undefined
        ? sanitizeText(req.body.senderName, 80)
        : rec.senderName;
    const paragraphs =
      req.body?.paragraphs !== undefined
        ? sanitizeParagraphs(req.body.paragraphs)
        : rec.paragraphs;

    if (!recipientName || paragraphs.length === 0) {
      res.status(400).json({ error: "يجب أن يحتوي الظرف على اسم المستلم وفقرة واحدة على الأقل." });
      return;
    }

    rec.recipientName = recipientName;
    rec.senderName = senderName;
    if (req.body?.theme !== undefined) rec.theme = validateTheme(req.body.theme);
    if (req.body?.fontStyle !== undefined) rec.fontStyle = validateFont(req.body.fontStyle);
    if (req.body?.sealColor !== undefined) rec.sealColor = validateSeal(req.body.sealColor);
    if (req.body?.photoUrl !== undefined) rec.photoUrl = sanitizePhotoUrl(req.body.photoUrl);
    if (req.body?.photoCaption !== undefined) {
      rec.photoCaption = sanitizeText(req.body.photoCaption, 400) || null;
    }
    if (req.body?.musicUrl !== undefined) rec.musicUrl = sanitizeMusicUrl(req.body.musicUrl);
    rec.paragraphs = paragraphs;
    persistStore();

    res.json({
      id: rec.id,
      editToken: rec.editToken,
      recipientName: rec.recipientName,
      senderName: rec.senderName,
      theme: rec.theme,
      fontStyle: rec.fontStyle,
      sealColor: rec.sealColor,
      paragraphs: rec.paragraphs,
      photoUrl: rec.photoUrl,
      photoCaption: rec.photoCaption,
      musicUrl: rec.musicUrl,
      openedAt: rec.openedAt,
      openCount: rec.openCount,
      replyText: rec.replyText,
      repliedAt: rec.repliedAt,
      expiresAt: rec.expiresAt,
      isExpired: isExpired(rec),
      createdAt: rec.createdAt,
    });
  });

  // Delete / revoke a message permanently
  app.delete("/api/editor/:editToken", (req: Request, res: Response) => {
    const token = String(req.params.editToken);
    const id = editTokenIndex.get(token);
    if (!id) {
      res.status(404).json({ error: "رابط المحرّر غير صالح." });
      return;
    }
    const rec = messages.get(id);
    if (rec?.photoUrl?.startsWith("/uploads/")) {
      const target = path.join(UPLOADS_DIR, path.basename(rec.photoUrl));
      try {
        if (fs.existsSync(target)) fs.unlinkSync(target);
      } catch {
        // ignore cleanup errors
      }
    }
    editTokenIndex.delete(token);
    messages.delete(id);
    persistStore();
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Mirsal server running at http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
