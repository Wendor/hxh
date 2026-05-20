import * as fs from "fs";
import * as path from "path";
import { AxiosInstance } from "axios";
import { CONFIG } from "./config";
import { cachePathForImage, isCached, sleep } from "./utils";
import { Chapter, ChapterPage } from "./scraper";

export interface DownloadedPage {
  index: number;
  filePath: string;
  ext: string;
}

export async function downloadChapterImages(
  client: AxiosInstance,
  chapter: Chapter,
  pages: ChapterPage[]
): Promise<DownloadedPage[]> {
  const results: DownloadedPage[] = [];

  for (const page of pages) {
    const ext = detectExt(page.url);
    const filePath = cachePathForImage(
      CONFIG.cacheDir,
      CONFIG.mangaId,
      chapter.id,  // UUID строка
      page.index,
      ext
    );

    if (isCached(filePath)) {
      console.log(`  [cache] стр. ${page.index + 1}/${pages.length}`);
    } else {
      console.log(`  [download] стр. ${page.index + 1}/${pages.length}: ${page.url}`);
      await downloadImage(client, page.url, filePath);
      await sleep(CONFIG.requestDelay);
    }

    results.push({ index: page.index, filePath, ext });
  }

  return results.sort((a, b) => a.index - b.index);
}

async function downloadImage(
  client: AxiosInstance,
  url: string,
  destPath: string
): Promise<void> {
  const resp = await client.get<Buffer>(url, {
    responseType: "arraybuffer",
    headers: {
      Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    },
    validateStatus: () => true,
  });

  if (resp.status !== 200) {
    throw new Error(`HTTP ${resp.status} при загрузке ${url}`);
  }

  const data = resp.data as unknown as ArrayBuffer;
  fs.writeFileSync(destPath, Buffer.from(data));
}

function detectExt(url: string): string {
  const m = url.match(/\.(jpe?g|png|webp|gif)(\?|$)/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}

