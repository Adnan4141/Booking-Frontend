import type { Resource } from "@prisma/client";

/** Public API shape for catalog (no secrets). */
export type ResourcePublicDto = {
  id: string;
  kind: Resource["kind"];
  slug: string | null;
  name: string;
  description: string | null;
  imageUrl: string;
  imageAlt: string;
  basePrice: number;
  priceUnit: Resource["priceUnit"];
  status: Resource["status"];
  isActive: boolean;
  metadata: unknown;
  // Structured metadata
  tier: string | null;
  guestCount: number | null;
  guestLabel: string | null;
  featureIcon: string | null;
  featureLabel: string | null;
  capacityLabel: string | null;
  blurb: string | null;
};

export function toResourcePublicDto(r: Resource): ResourcePublicDto {
  return {
    id: r.id,
    kind: r.kind,
    slug: r.slug,
    name: r.name,
    description: r.description,
    imageUrl: r.imageUrl,
    imageAlt: r.imageAlt,
    basePrice: r.basePrice,
    priceUnit: r.priceUnit,
    status: r.status,
    isActive: r.isActive,
    metadata: r.metadata,
    tier: r.tier,
    guestCount: r.guestCount,
    guestLabel: r.guestLabel,
    featureIcon: r.featureIcon,
    featureLabel: r.featureLabel,
    capacityLabel: r.capacityLabel,
    blurb: r.blurb,
  };
}
