/**
 * Helper lampiran berbasis Base64 Data URI.
 *
 * Filesystem serverless Vercel bersifat read-only, jadi file kecil disimpan
 * langsung pada kolom text di database sebagai data URI tervalidasi.
 */

export const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;
export const MAX_ATTACHMENT_LABEL = "2MB";

const IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
];

const ATTACHMENT_MIME_TYPES = [
  ...IMAGE_MIME_TYPES,
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
];

export const ATTACHMENT_ACCEPT =
  "image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv";

type ParsedDataUrl = { mime: string; base64: string };

function parseDataUrl(value: string): ParsedDataUrl | null {
  const match = /^data:([a-z0-9.+/-]+);base64,([a-z0-9+/=\s]+)$/i.exec(value);
  if (!match) return null;
  return { mime: match[1].toLowerCase(), base64: match[2] };
}

function decodedBase64Bytes(base64: string): number {
  const clean = base64.replace(/\s/g, "");
  if (!clean) return 0;
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - padding;
}

export function isDataUrl(value: string | null | undefined): boolean {
  return Boolean(value && value.startsWith("data:"));
}

export function isImageDataUrl(value: string | null | undefined): boolean {
  return Boolean(value && /^data:image\//i.test(value));
}

export function validateAttachmentDataUrl(
  value: string,
  options: { imagesOnly?: boolean } = {},
): string | null {
  const parsed = parseDataUrl(value);
  if (!parsed) {
    return "Lampiran harus berupa file Base64 yang valid.";
  }

  const allowed = options.imagesOnly
    ? IMAGE_MIME_TYPES
    : ATTACHMENT_MIME_TYPES;
  if (!allowed.includes(parsed.mime)) {
    return options.imagesOnly
      ? "Format gambar tidak didukung (PNG, JPG, WEBP, GIF)."
      : "Tipe file tidak didukung (gambar, PDF, DOC/DOCX, XLS/XLSX, TXT/CSV).";
  }

  if (decodedBase64Bytes(parsed.base64) > MAX_ATTACHMENT_BYTES) {
    return `Ukuran file maksimal ${MAX_ATTACHMENT_LABEL}.`;
  }

  return null;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Kompresi gambar di browser (canvas) agar avatar tetap kecil sebelum
 * disimpan sebagai data URI. Hanya dipanggil dari komponen client.
 */
export function compressImageFile(
  file: File,
  maxDimension = 256,
  quality = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("File bukan gambar."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca gambar."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Gambar tidak dapat dibuka."));
      image.onload = () => {
        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height),
        );
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Canvas tidak tersedia."));
          return;
        }
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.src = String(reader.result ?? "");
    };
    reader.readAsDataURL(file);
  });
}
