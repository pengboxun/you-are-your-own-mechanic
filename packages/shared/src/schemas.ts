import { z } from "zod";

export const VehicleSchema = z.object({
  year: z.number().int().min(1950).max(2100),
  make: z.string().min(1).max(40),
  model: z.string().min(1).max(60),
  engineHint: z.string().max(60).optional(),
});
export type Vehicle = z.infer<typeof VehicleSchema>;

export const ToolSchema = z.object({
  name: z.string(),
  drive: z.enum(["1/4\"", "3/8\"", "1/2\""]).optional(),
  required: z.boolean(),
  why: z.string().optional(),
});
export type Tool = z.infer<typeof ToolSchema>;

export const PartSchema = z.object({
  name: z.string(),
  oemHint: z.string().optional(),
});
export type Part = z.infer<typeof PartSchema>;

export const VideoSchema = z.object({
  youtubeId: z.string(),
  title: z.string(),
  channel: z.string(),
  minutes: z.number().nonnegative().optional(),
  confidence: z.number().min(0).max(1),
});
export type Video = z.infer<typeof VideoSchema>;

export const DifficultySchema = z.number().int().min(1).max(5);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const RepairGuideSchema = z.object({
  repair: z.string(),
  vehicle: VehicleSchema,
  difficulty: DifficultySchema,
  difficultyReason: z.string(),
  estimatedMinutes: z.number().int().positive(),
  tools: z.array(ToolSchema).min(1),
  parts: z.array(PartSchema),
  safety: z.array(z.string()),
  videos: z.array(VideoSchema).min(1),
  confidence: z.number().min(0).max(1),
  lastBuilt: z.string().datetime(),
  premium: z.boolean().default(false),
});
export type RepairGuide = z.infer<typeof RepairGuideSchema>;

export const GuideRequestSchema = z.object({
  year: z.number().int().min(1950).max(2100),
  make: z.string().min(1).max(40),
  model: z.string().min(1).max(60),
  part: z.string().min(1).max(80),
  engineHint: z.string().max(60).optional(),
});
export type GuideRequest = z.infer<typeof GuideRequestSchema>;

export const GuideResponseSchema = z.object({
  guide: RepairGuideSchema,
  cached: z.boolean(),
});
export type GuideResponse = z.infer<typeof GuideResponseSchema>;

export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export function cacheKey(req: GuideRequest): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const parts = [req.year, norm(req.make), norm(req.model), norm(req.part)];
  if (req.engineHint) parts.push(norm(req.engineHint));
  return parts.join(":");
}
