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
