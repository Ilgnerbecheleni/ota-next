import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import mime from "mime";

export function storageDir() {
  return process.env.STORAGE_DIR || "./uploads";
}

export function ensureStorage() {
  const dir = storageDir();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function sha256OfBuffer(buf: Buffer) {
  const h = createHash("sha256");
  h.update(buf);
  return h.digest("hex");
}

export function filePath(id: string, fileName: string) {
  // salva físico como <id>.bin para simplificar
  const ext = path.extname(fileName) || ".bin";
  return path.join(storageDir(), `${id}${ext}`);
}

export function guessMime(fileName: string) {
  return mime.getType(fileName) || "application/octet-stream";
}
