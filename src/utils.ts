import * as fs from "fs";
import * as path from "path";

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, "_").trim();
}

export function formatChapterNum(num: string): string {
  const n = parseFloat(num);
  return isNaN(n) ? num : n.toString().padStart(4, "0");
}

export function cachePathForImage(
  cacheDir: string,
  mangaId: string,
  chapterId: string,
  pageIndex: number,
  ext = "jpg"
): string {
  const dir = path.join(cacheDir, String(mangaId), String(chapterId));
  ensureDir(dir);
  return path.join(dir, `${String(pageIndex).padStart(4, "0")}.${ext}`);
}

export function isCached(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    return stat.size > 100; // файл должен быть непустым
  } catch {
    return false;
  }
}
