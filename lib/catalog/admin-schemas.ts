import { z } from "zod";
import { CatalogStatus, PriceUnit, ResourceKind } from "@prisma/client";

const kindEnum = z.nativeEnum(ResourceKind);
const priceUnitEnum = z.nativeEnum(PriceUnit);
const statusEnum = z.nativeEnum(CatalogStatus);
const localImagePath = /^\/[a-zA-Z0-9/_\-.]+\.(?:png|jpg|jpeg|webp|gif|avif|svg)$/;

const imageUrlSchema = z
  .string()
  .max(2000)
  .refine(
    (value) => {
      if (localImagePath.test(value)) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    "Use an absolute http(s) URL or an app-local path like /uploads/room-a.jpg.",
  );

export const adminResourceCreateSchema = z.object({
  id: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/i, "Use letters, numbers, and hyphens."),
  kind: kindEnum,
  slug: z.string().min(1).max(128).optional().nullable(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  imageUrl: imageUrlSchema,
  imageAlt: z.string().min(1).max(500),
  basePrice: z.number().nonnegative(),
  priceUnit: priceUnitEnum,
  status: statusEnum.optional(),
  isActive: z.boolean().optional(),
  metadata: z.unknown().optional(),
  // Structured metadata columns
  tier: z.string().max(100).optional().nullable(),
  guestCount: z.number().int().nonnegative().optional().nullable(),
  guestLabel: z.string().max(200).optional().nullable(),
  featureIcon: z.string().max(100).optional().nullable(),
  featureLabel: z.string().max(200).optional().nullable(),
  capacityLabel: z.string().max(200).optional().nullable(),
  blurb: z.string().max(2000).optional().nullable(),
});

export const adminResourcePatchSchema = adminResourceCreateSchema.partial().omit({ id: true });

export type AdminResourceCreate = z.infer<typeof adminResourceCreateSchema>;
export type AdminResourcePatch = z.infer<typeof adminResourcePatchSchema>;
