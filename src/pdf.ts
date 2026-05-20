import * as fs from "fs";
import * as path from "path";
import { PDFDocument, PDFImage } from "pdf-lib";
import { Jimp, JimpMime } from "jimp";
import { DownloadedPage } from "./downloader";
import { ensureDir } from "./utils";


// A5 в points (1pt = 1/72 дюйма): 148.5мм × 210мм
const A5_WIDTH_PT = 419.53;
const A5_HEIGHT_PT = 595.28;

export async function buildPdf(
  pages: DownloadedPage[],
  outputPath: string,
  volumeLabel: string
): Promise<void> {
  ensureDir(path.dirname(outputPath));

  console.log(`[pdf] Создаём PDF: ${outputPath}`);
  console.log(`[pdf] Страниц: ${pages.length}, формат A5 (${A5_WIDTH_PT.toFixed(0)}×${A5_HEIGHT_PT.toFixed(0)} pt)`);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(volumeLabel);
  pdfDoc.setCreator("hxh-scraper");

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    process.stdout.write(`\r[pdf] Добавляем стр. ${i + 1}/${pages.length}...`);

    const imgBytes = fs.readFileSync(page.filePath);
    let pdfImage: PDFImage;

    try {
      let embedBytes = imgBytes;
      if (page.ext === "png") {
        // Конвертируем PNG→JPEG для уменьшения размера PDF
        const jimpImg = await Jimp.read(imgBytes as unknown as Buffer);
        embedBytes = Buffer.from(await jimpImg.getBuffer(JimpMime.jpeg, { quality: 90 }));
      }
      pdfImage = await pdfDoc.embedJpg(embedBytes);
    } catch {
      try {
        pdfImage = await pdfDoc.embedPng(imgBytes);
      } catch {
        console.warn(`\n[pdf] Пропускаем стр. ${i + 1} (не удалось встроить изображение)`);
        continue;
      }
    }

    const { width: imgW, height: imgH } = pdfImage;
    const landscape = imgW > imgH;
    const pageW = landscape ? A5_HEIGHT_PT : A5_WIDTH_PT;
    const pageH = landscape ? A5_WIDTH_PT : A5_HEIGHT_PT;

    const pdfPage = pdfDoc.addPage([pageW, pageH]);

    const scale = Math.min(pageW / imgW, pageH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;

    pdfPage.drawImage(pdfImage, { x, y, width: drawW, height: drawH });
  }

  process.stdout.write("\n");

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  fs.writeFileSync(outputPath, pdfBytes);

  const sizeMb = (pdfBytes.length / 1024 / 1024).toFixed(1);
  console.log(`[pdf] Готово: ${outputPath} (${sizeMb} МБ)`);
}

// Если нужно несколько глав в одном PDF — объединяем все страницы
export async function buildVolumePdf(
  chapterPages: Array<{ chapter: string; pages: DownloadedPage[] }>,
  outputPath: string,
  volumeLabel: string
): Promise<void> {
  const allPages: DownloadedPage[] = [];

  // Добавляем обложку главы (title page) для каждой главы перед её страницами
  for (const { pages } of chapterPages) {
    allPages.push(...pages);
  }

  await buildPdf(allPages, outputPath, volumeLabel);
}
