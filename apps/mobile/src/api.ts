import {
  GuideResponseSchema,
  type GuideRequest,
  type GuideResponse,
} from "@mechanic/shared";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";

export async function fetchGuide(req: GuideRequest): Promise<GuideResponse> {
  const res = await fetch(`${BASE_URL}/api/guide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    throw new Error(`Guide request failed: ${res.status}`);
  }
  const json = await res.json();
  return GuideResponseSchema.parse(json);
}
