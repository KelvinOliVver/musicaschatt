import { createServerFn } from "@tanstack/react-start";
import type { TrackSource } from "./types";

const BROWSER_HEADERS: Record<string, string> = { Accept: "application/json, text/plain, */*", "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8" };

interface TrackMetadata {
  title: string | null;
  author: string | null;
  thumbnail: string | null;
}

interface OEmbedResponse {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
}

export const getTrackMetadata = createServerFn({ method: "GET" })
  .inputValidator((input: { source: TrackSource; trackId: string }) => {
    if (!["youtube", "instagram", "tiktok"].includes(input.source)) throw new Error("Fonte inválida.");
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(input.trackId)) throw new Error("Id inválido.");
    return input;
  })
  .handler(async ({ data }): Promise<TrackMetadata> => {
    if (data.source === "instagram") {
      // O oEmbed do Instagram exige token; o player mostra um título padrão.
      return { title: null, author: null, thumbnail: null };
    }
    if (data.source === "tiktok") {
      try {
        const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(`https://www.tiktok.com/@/video/${data.trackId}`)}`, { headers: BROWSER_HEADERS });
        if (!response.ok) return { title: null, author: null, thumbnail: null };
        const payload = (await response.json()) as OEmbedResponse;
        return { title: payload.title?.trim() || null, author: payload.author_name ?? null, thumbnail: payload.thumbnail_url ?? null };
      } catch {
        return { title: null, author: null, thumbnail: null };
      }
    }
    const oembedUrl = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${data.trackId}`)}`;
    const fallbackThumb = `https://i.ytimg.com/vi/${data.trackId}/hqdefault.jpg`;
    try {
      const response = await fetch(oembedUrl, { headers: BROWSER_HEADERS });
      if (!response.ok) return { title: null, author: null, thumbnail: fallbackThumb };
      const payload = (await response.json()) as OEmbedResponse;
      return { title: payload.title ?? null, author: payload.author_name ?? null, thumbnail: payload.thumbnail_url ?? fallbackThumb };
    } catch {
      return { title: null, author: null, thumbnail: fallbackThumb };
    }
  });
