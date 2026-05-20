import * as path from "path";
import { CONFIG } from "./config";
import { createHttpClient } from "./auth";
import { fetchChapterList, fetchChapterPages, Chapter } from "./scraper";
import { downloadChapterImages, DownloadedPage } from "./downloader";
import { buildVolumePdf } from "./pdf";
import { ensureDir, sanitizeFilename, sleep } from "./utils";

async function main(): Promise<void> {
  const { targetVolume } = CONFIG;

  console.log("=".repeat(60));
  console.log(`Hunter x Hunter (Цветная) — Том ${targetVolume} [MangaDex RU]`);
  console.log("=".repeat(60));

  ensureDir(CONFIG.cacheDir);
  ensureDir(CONFIG.outputDir);

  const client = createHttpClient();

  // 1. Список глав
  const allChapters = await fetchChapterList(client);

  // 2. Фильтр по тому
  const volumeChapters = allChapters
    .filter((ch) => ch.volume === String(targetVolume))
    .sort((a, b) => parseFloat(a.number) - parseFloat(b.number));

  if (volumeChapters.length === 0) {
    const volumes = [...new Set(allChapters.map((c) => c.volume))].sort(
      (a, b) => parseFloat(a) - parseFloat(b)
    );
    throw new Error(
      `Том ${targetVolume} не найден. Доступные тома: ${volumes.join(", ")}`
    );
  }

  const totalPages = volumeChapters.reduce((s, c) => s + c.pages, 0);
  console.log(`\n[main] Том ${targetVolume}: ${volumeChapters.length} глав, ~${totalPages} страниц\n`);

  // 3. Скачиваем изображения
  const chapterResults: Array<{ chapter: Chapter; pages: DownloadedPage[] }> = [];

  for (let i = 0; i < volumeChapters.length; i++) {
    const chapter = volumeChapters[i];
    console.log(`[main] Глава ${i + 1}/${volumeChapters.length}: ${chapter.title} (гл. ${chapter.number})`);

    const pageUrls = await fetchChapterPages(client, chapter);
    console.log(`       ${pageUrls.length} страниц`);

    const downloaded = await downloadChapterImages(client, chapter, pageUrls);
    chapterResults.push({ chapter, pages: downloaded });

    if (i < volumeChapters.length - 1) await sleep(CONFIG.requestDelay);
  }

  // 4. Собираем PDF
  console.log("\n[main] Собираем PDF...");
  const label = `Hunter x Hunter (Цветная) — Том ${targetVolume}`;
  const filename = sanitizeFilename(`HxH_Color_Vol${String(targetVolume).padStart(2, "0")}.pdf`);
  const outputPath = path.join(CONFIG.outputDir, filename);

  await buildVolumePdf(
    chapterResults.map(({ chapter, pages }) => ({ chapter: chapter.title, pages })),
    outputPath,
    label
  );

  console.log("\n" + "=".repeat(60));
  console.log(`PDF готов: ${path.resolve(outputPath)}`);
  console.log("=".repeat(60));
}

main().catch((err) => {
  console.error("\n[ERROR]", err instanceof Error ? err.message : err);
  process.exit(1);
});
