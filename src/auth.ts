import axios, { AxiosInstance } from "axios";
import { CONFIG } from "./config";

export function createHttpClient(): AxiosInstance {
  return axios.create({
    timeout: CONFIG.requestTimeout,
    headers: {
      // MangaDex требует идентифицируемый User-Agent
      "User-Agent": "hxh-pdf-builder/1.0",
      Accept: "application/json",
    },
  });
}
