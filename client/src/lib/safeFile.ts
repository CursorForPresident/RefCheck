const ALLOWED = new Set(["pdf", "png", "jpg", "jpeg", "webp", "gif", "txt", "csv", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp"]);
const BLOCKED = new Set(["exe", "bat", "cmd", "com", "msi", "scr", "dll", "js", "mjs", "cjs", "html", "htm", "svg", "php", "sh", "ps1", "vbs", "jar", "apk", "iso", "lnk", "hta"]);
const ZIP = new Set(["docx", "xlsx", "pptx", "odt", "ods", "odp"]);
const MAX_BYTES = 15 * 1024 * 1024;

function starts(bytes: Uint8Array, signature: number[]) {
  return signature.every((value, index) => bytes[index] === value);
}

export function fileExtension(name: string) {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function inspectBytes(name: string, bytes: Uint8Array, size: number) {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "";
  if (!base || base.startsWith(".") || base.includes("\0")) return "Dieser Dateiname ist nicht erlaubt.";
  const parts = base.toLowerCase().split(".");
  if (parts.length < 2) return "Die Datei braucht eine bekannte Endung, zum Beispiel PDF oder PNG.";
  const ext = parts.pop() ?? "";
  if (BLOCKED.has(ext) || parts.some(part => BLOCKED.has(part)) || !ALLOWED.has(ext)) return "Nur Dokumente und Bilder. Programme und Skripte werden abgelehnt.";
  if (size <= 0 || size > MAX_BYTES) return "Die Datei ist leer oder größer als 15 MB.";
  const known = ext === "pdf" ? starts(bytes, [0x25, 0x50, 0x44, 0x46])
    : ext === "png" ? starts(bytes, [0x89, 0x50, 0x4e, 0x47])
    : ext === "jpg" || ext === "jpeg" ? starts(bytes, [0xff, 0xd8, 0xff])
    : ext === "gif" ? starts(bytes, [0x47, 0x49, 0x46, 0x38])
    : ext === "webp" ? starts(bytes, [0x52, 0x49, 0x46, 0x46]) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    : ext === "doc" || ext === "xls" || ext === "ppt" ? starts(bytes, [0xd0, 0xcf, 0x11, 0xe0])
    : ZIP.has(ext) ? starts(bytes, [0x50, 0x4b, 0x03, 0x04]) || starts(bytes, [0x50, 0x4b, 0x05, 0x06]) || starts(bytes, [0x50, 0x4b, 0x07, 0x08])
    : ext === "txt" || ext === "csv" ? bytes.length > 0 && !bytes.includes(0) : false;
  return known ? null : "Der Inhalt passt nicht zur Endung. Die Datei wurde abgelehnt.";
}

const VIDEO_MAX = 80 * 1024 * 1024;
export async function acceptVideo(file: File) {
  if (file.size <= 0 || file.size > VIDEO_MAX) return "Das Video ist leer oder größer als 80 MB.";
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const webm = starts(head, [0x1a, 0x45, 0xdf, 0xa3]);
  const ogg = starts(head, [0x4f, 0x67, 0x67, 0x53]);
  const mp4 = head.length > 8 && head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70;
  return webm || ogg || mp4 ? null : "Nur echte Video-Dateien (MP4, WebM, OGG).";
}
export async function acceptUpload(file: File) {
  const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  return inspectBytes(file.name, head, file.size);
}

export function renameKeepingExtension(current: string, nextBase: string) {
  const ext = fileExtension(current);
  const clean = nextBase.replace(/[\\/:*?"<>|.\u0000]/g, " ").replace(/\s+/g, " ").trim();
  if (!clean || !ext) return null;
  return `${clean}.${ext}`;
}
