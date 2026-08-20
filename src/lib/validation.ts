import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";
import { floatingToStored, isFloatingDateTime } from "@/lib/floating";

export const credentialsSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(32, "Username must be at most 32 characters")
    .regex(/^[a-zA-Z0-9._-]+$/, "Use letters, numbers, dots, dashes or underscores"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200, "Password must be at most 200 characters"),
});

/** Long enough for a descriptive summary, short enough to stay one ICS line. */
export const TITLE_MAX_LENGTH = 120;

const floatingDateTime = z
  .string()
  .refine(isFloatingDateTime, "Expected a floating date-time like 2026-08-21T09:00:00");

const title = z.string().trim().max(TITLE_MAX_LENGTH, "Title is too long");

const eventFields = {
  category: z.enum(CATEGORIES),
  title: title.default(""),
  startsAt: floatingDateTime,
  endsAt: floatingDateTime,
  notes: z.string().max(2000).default(""),
};

function endsAfterStart(startsAt: string, endsAt: string) {
  return floatingToStored(endsAt) > floatingToStored(startsAt);
}

export const createEventSchema = z.object(eventFields).refine(
  (value) => endsAfterStart(value.startsAt, value.endsAt),
  { message: "End time must be after the start time", path: ["endsAt"] },
);

export const updateEventSchema = z
  .object({
    category: eventFields.category.optional(),
    title: title.optional(),
    startsAt: floatingDateTime.optional(),
    endsAt: floatingDateTime.optional(),
    notes: z.string().max(2000).optional(),
  })
  .refine(
    (value) =>
      value.startsAt === undefined ||
      value.endsAt === undefined ||
      endsAfterStart(value.startsAt, value.endsAt),
    { message: "End time must be after the start time", path: ["endsAt"] },
  );

/** Flattens a ZodError into a single readable sentence for the UI. */
export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid request";
}
