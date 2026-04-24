import Anthropic from "@anthropic-ai/sdk";
import {
  RepairGuideSchema,
  type GuideRequest,
  type RepairGuide,
} from "@mechanic/shared";
import { searchRepairVideos, fetchTranscript } from "./youtube";

type Env = {
  ANTHROPIC_API_KEY: string;
  YOUTUBE_API_KEY: string;
};

const SYSTEM_PROMPT = `You are an expert automotive diagnostic and repair assistant helping a DIY mechanic prepare for a specific repair job.

Given:
- A vehicle (year, make, model, optional engine hint)
- A repair or part to replace
- Transcripts from 1-3 top YouTube tutorial videos for that exact repair

Produce a precise, structured repair guide. Be specific about tool sizes (e.g. "10mm socket", not "a wrench"), extensions needed (e.g. "3 inch 1/4\\" drive extension"), and any specialty tools. Ground tool choices in what the videos actually show — do not invent.

Rate difficulty 1 (cabin-air-filter easy) to 5 (timing-belt hard). Include realistic estimated_minutes for someone with basic hand-tool experience.

If the transcripts are thin or don't clearly cover this exact repair on this exact vehicle, set confidence lower and say so in difficulty_reason.

CRITICAL — fluid and torque specs: For any fluid specification (oil viscosity, coolant type, brake fluid grade, transmission fluid type) or torque value, ONLY report values that appear verbatim in the provided transcripts. Do NOT use your training knowledge to fill in specs — a transcript may be for a different trim, engine, or model year and could be wrong. If a spec is not explicitly stated in any transcript, add a safety item: "Verify [spec name] in your owner's manual or on the underhood sticker — do not rely on this guide."`;

const GUIDE_TOOL: Anthropic.Tool = {
  name: "emit_repair_guide",
  description: "Emit a structured repair guide for the user.",
  input_schema: {
    type: "object",
    properties: {
      repair: { type: "string" },
      vehicle: {
        type: "object",
        properties: {
          year: { type: "integer" },
          make: { type: "string" },
          model: { type: "string" },
          engineHint: { type: "string" },
        },
        required: ["year", "make", "model"],
      },
      difficulty: { type: "integer", minimum: 1, maximum: 5 },
      difficultyReason: { type: "string" },
      estimatedMinutes: { type: "integer", minimum: 1 },
      tools: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            drive: { type: "string", enum: ["1/4\"", "3/8\"", "1/2\""] },
            required: { type: "boolean" },
            why: { type: "string" },
          },
          required: ["name", "required"],
        },
      },
      parts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            oemHint: { type: "string" },
          },
          required: ["name"],
        },
      },
      safety: { type: "array", items: { type: "string" } },
      videos: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          properties: {
            youtubeId: { type: "string" },
            title: { type: "string" },
            channel: { type: "string" },
            minutes: { type: "number" },
            confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["youtubeId", "title", "channel", "confidence"],
        },
      },
      confidence: { type: "number", minimum: 0, maximum: 1 },
    },
    required: [
      "repair",
      "vehicle",
      "difficulty",
      "difficultyReason",
      "estimatedMinutes",
      "tools",
      "parts",
      "safety",
      "videos",
      "confidence",
    ],
  },
};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms),
    ),
  ]);
}

export async function buildGuide(
  req: GuideRequest,
  env: Env,
): Promise<RepairGuide> {
  const query = `${req.year} ${req.make} ${req.model} ${req.part} replacement`;
  const videos = await searchRepairVideos(query, env.YOUTUBE_API_KEY, 2);

  const transcripts = await Promise.all(
    videos.map(async (v) => ({
      video: v,
      transcript: await withTimeout(fetchTranscript(v.youtubeId), 8_000).catch(
        () => "",
      ),
    })),
  );

  const videoContext = transcripts
    .map(
      (t, i) =>
        `<video index="${i + 1}" id="${t.video.youtubeId}" title="${t.video.title}" channel="${t.video.channel}">\n${t.transcript.slice(0, 4_000) || "(no transcript available)"}\n</video>`,
    )
    .join("\n\n");

  const userMessage = `Vehicle: ${req.year} ${req.make} ${req.model}${req.engineHint ? ` (${req.engineHint})` : ""}
Repair: ${req.part}

Reference videos (use these to ground tool choices — prefer tools that multiple videos agree on):

${videoContext}

Emit the repair guide now.`;

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  const resp = await client.messages.create(
    {
      model: "claude-haiku-4-5-20251001",
      max_tokens: 2048,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      tools: [GUIDE_TOOL],
      tool_choice: { type: "tool", name: "emit_repair_guide" },
      messages: [{ role: "user", content: userMessage }],
    },
    { signal: AbortSignal.timeout(25_000) },
  );

  const toolUse = resp.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
  );
  if (!toolUse) {
    throw new Error("Claude did not return a tool_use block");
  }

  const draft = {
    ...(toolUse.input as object),
    lastBuilt: new Date().toISOString(),
    premium: false,
  };

  return RepairGuideSchema.parse(draft);
}
