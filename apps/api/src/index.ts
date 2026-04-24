import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  GuideRequestSchema,
  cacheKey,
  type GuideResponse,
  type RepairGuide,
} from "@mechanic/shared";
import { buildGuide } from "./guide";

type Bindings = {
  GUIDES: KVNamespace;
  ANTHROPIC_API_KEY: string;
  YOUTUBE_API_KEY: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use("*", cors());

app.get("/", (c) => c.text("mechanic-api ok"));

app.get("/api/vehicle-image", async (c) => {
  const make = c.req.query("make") ?? "";
  const model = c.req.query("model") ?? "";
  const year = c.req.query("year") ?? "";
  if (!make) return c.json({ url: null });

  for (const title of [
    year ? `${year} ${make} ${model}` : null,
    `${make} ${model}`,
    make,
  ].filter((t): t is string => !!t)) {
    const slug = encodeURIComponent(title.trim().replace(/\s+/g, "_"));
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`,
        { headers: { "User-Agent": "YouAreYourOwnMechanic/1.0 (cgpetey@gmail.com)" } },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        thumbnail?: { source: string };
        originalimage?: { source: string };
      };
      // Prefer thumbnail; skip SVG-derived images and fall back to originalimage
      const src = [data.thumbnail?.source, data.originalimage?.source]
        .filter((s): s is string => !!s && !s.includes(".svg"))
        .at(0);
      if (src) return c.json({ url: src });
    } catch {}
  }

  return c.json({ url: null });
});

app.get("/api/image-proxy", async (c) => {
  const url = c.req.query("url");
  if (!url) return c.text("missing url", 400);

  const upstream = await fetch(url, {
    headers: {
      "User-Agent": "YouAreYourOwnMechanic/1.0 (cgpetey@gmail.com)",
      "Referer": "https://en.wikipedia.org/",
    },
  });
  if (!upstream.ok) return c.text("upstream error", 502);

  const contentType = upstream.headers.get("Content-Type") ?? "image/jpeg";
  return new Response(upstream.body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
});

app.post("/api/guide", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = GuideRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "bad_request", message: parsed.error.message },
      400,
    );
  }
  const req = parsed.data;
  const key = cacheKey(req);

  const cached = await c.env.GUIDES.get<RepairGuide>(key, "json");
  if (cached) {
    const resp: GuideResponse = { guide: cached, cached: true };
    return c.json(resp);
  }

  let guide;
  try {
    guide = await buildGuide(req, c.env);
  } catch (e) {
    return c.json(
      { error: "build_failed", message: (e as Error).message },
      502,
    );
  }

  await c.env.GUIDES.put(key, JSON.stringify(guide), {
    expirationTtl: 60 * 60 * 24 * 90, // 90 days
  });

  const resp: GuideResponse = { guide, cached: false };
  return c.json(resp);
});

export default app;
