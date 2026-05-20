import { AxiosInstance } from "axios";
import { CONFIG } from "./config";
import { sleep } from "./utils";

export interface Chapter {
  id: string;
  number: string;
  title: string;
  volume: string;
  pages: number;
}

export interface ChapterPage {
  index: number;
  url: string;
}

interface MangaDexChapter {
  id: string;
  attributes: {
    chapter: string | null;
    title: string | null;
    volume: string | null;
    pages: number;
    translatedLanguage: string;
  };
}

export async function fetchChapterList(client: AxiosInstance): Promise<Chapter[]> {
  const url = `${CONFIG.mangadexApiUrl}/manga/${CONFIG.mangaId}/feed`;
  const all: Chapter[] = [];
  let offset = 0;
  const limit = 100;

  console.log("[scraper] Загружаем список глав с MangaDex...");

  while (true) {
    const resp = await client.get<{ data: MangaDexChapter[]; total: number }>(url, {
      params: {
        "translatedLanguage[]": CONFIG.language,
        "order[volume]": "asc",
        "order[chapter]": "asc",
        limit,
        offset,
      },
    });

    const { data, total } = resp.data;
    for (const ch of data) {
      const a = ch.attributes;
      all.push({
        id: ch.id,
        number: a.chapter ?? "0",
        title: a.title ?? `Глава ${a.chapter ?? "?"}`,
        volume: a.volume ?? "1",
        pages: a.pages,
      });
    }

    offset += data.length;
    if (offset >= total) break;
    await sleep(CONFIG.requestDelay);
  }

  console.log(`[scraper] Найдено ${all.length} глав на ${CONFIG.language}`);
  return all;
}

export async function fetchChapterPages(
  client: AxiosInstance,
  chapter: Chapter
): Promise<ChapterPage[]> {
  await sleep(CONFIG.requestDelay);

  const resp = await client.get<{
    baseUrl: string;
    chapter: { hash: string; data: string[] };
  }>(`${CONFIG.mangadexApiUrl}/at-home/server/${chapter.id}`);

  const { baseUrl, chapter: ch } = resp.data;

  return ch.data.map((filename, i) => ({
    index: i,
    url: `${baseUrl}/data/${ch.hash}/${filename}`,
  }));
}
