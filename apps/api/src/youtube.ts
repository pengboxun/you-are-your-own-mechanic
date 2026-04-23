import { YoutubeTranscript } from "youtube-transcript";
import type { Video } from "@mechanic/shared";

type SearchItem = {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
  };
};

type SearchResponse = {
  items: SearchItem[];
};

export async function searchRepairVideos(
  query: string,
  apiKey: string,
  limit: number,
): Promise<Video[]> {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", String(limit));
  url.searchParams.set("q", query);
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("relevanceLanguage", "en");

  const res = await fetch(url.toString());
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`YouTube search failed: ${res.status} — ${body}`);
  }
  const data = (await res.json()) as SearchResponse;

  return data.items.map((item) => ({
    youtubeId: item.id.videoId,
    title: item.snippet.title,
    channel: item.snippet.channelTitle,
    confidence: 0.7, // refined later by Claude based on transcript match
  }));
}

export async function fetchTranscript(videoId: string): Promise<string> {
  const parts = await YoutubeTranscript.fetchTranscript(videoId);
  return parts.map((p) => p.text).join(" ");
}
