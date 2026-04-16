import { z } from "zod";

const isoDateTime = z
  .string()
  .min(1, "Date and time are required.")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid ISO date/time.");

export const availabilityQuerySchema = z
  .object({
    resourceId: z.string().min(1, "Resource is required."),
    startAt: isoDateTime,
    endAt: isoDateTime,
  })
  .refine((d) => new Date(d.endAt) > new Date(d.startAt), {
    message: "End must be after start.",
    path: ["endAt"],
  });

const MAX_BATCH_RESOURCE_IDS = 50;

export const availabilityBatchBodySchema = z
  .object({
    resourceIds: z
      .array(z.string().min(1))
      .min(1, "At least one resource id is required.")
      .max(MAX_BATCH_RESOURCE_IDS, `At most ${MAX_BATCH_RESOURCE_IDS} resources per request.`),
    startAt: isoDateTime,
    endAt: isoDateTime,
  })
  .refine((d) => new Date(d.endAt) > new Date(d.startAt), {
    message: "End must be after start.",
    path: ["endAt"],
  });

export const holdCreateSchema = z
  .object({
    resourceId: z.string().min(1, "Resource is required."),
    startAt: isoDateTime,
    endAt: isoDateTime,
  })
  .refine((d) => new Date(d.endAt) > new Date(d.startAt), {
    message: "End must be after start.",
    path: ["endAt"],
  });

export const bookingConfirmSchema = z.object({
  holdId: z.string().min(1, "Hold is required."),
  guestEmail: z.string().trim().email("Enter a valid email address."),
});

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
export type AvailabilityBatchBody = z.infer<typeof availabilityBatchBodySchema>;
export type HoldCreateInput = z.infer<typeof holdCreateSchema>;
export type BookingConfirmInput = z.infer<typeof bookingConfirmSchema>;
