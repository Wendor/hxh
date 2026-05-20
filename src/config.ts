export const CONFIG = {
  // MangaDex — цветная версия HxH (ru, без ватермарок)
  mangadexApiUrl: "https://api.mangadex.org",
  mangaId: "936f0ba5-ca65-4de4-99b1-528c02a4454d",
  language: "ru",

  // Том для скачивания
  targetVolume: 1,

  cacheDir: "./cache",
  outputDir: "./output",

  // MangaDex рекомендует не более 5 req/s
  requestDelay: 300,
  requestTimeout: 30_000,
};

export type Config = typeof CONFIG;
