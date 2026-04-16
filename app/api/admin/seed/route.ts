import type { Prisma } from "@prisma/client";
import { CatalogStatus } from "@prisma/client";
import { auth } from "@/auth";
import { sessionAllowsAdmin } from "@/lib/auth/admin-access";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";
import { prisma } from "@/lib/prisma";
import { CATALOG_RESOURCES } from "@/prisma/seed/catalog";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await auth();
  if (!sessionAllowsAdmin(session)) {
    return { ok: false as const, response: jsonError(403, "FORBIDDEN", "Admin access required.") };
  }
  return { ok: true as const, session };
}

function withSlotMetadata(resource: (typeof CATALOG_RESOURCES)[number]): Prisma.InputJsonValue {
  const metadata = (resource.metadata ?? {}) as Record<string, unknown>;

  if (resource.kind === "RESORT_VENUE") {
    return {
      ...metadata,
      slots: [
        { id: "DAY", label: "Day", start: "09:00", end: "17:00" },
        { id: "NIGHT", label: "Night", start: "17:00", end: "09:00+1" },
      ],
    } as Prisma.InputJsonValue;
  }

  return metadata as Prisma.InputJsonValue;
}

export async function POST() {
  try {
    const gate = await requireAdmin();
    if (!gate.ok) return gate.response;

    await prisma.$transaction(async (tx) => {
      await tx.hold.deleteMany({});
      await tx.booking.deleteMany({});

      for (const r of CATALOG_RESOURCES) {
        const metadata = withSlotMetadata(r);

        await tx.resource.upsert({
          where: { id: r.id as string },
          create: {
            ...r,
            status: CatalogStatus.AVAILABLE,
            metadata,
          },
          update: {
            kind: r.kind,
            slug: r.slug,
            name: r.name,
            description: r.description,
            imageUrl: r.imageUrl,
            imageAlt: r.imageAlt,
            basePrice: r.basePrice,
            priceUnit: r.priceUnit,
            status: CatalogStatus.AVAILABLE,
            isActive: r.isActive,
            metadata,
            tier: r.tier,
            guestCount: r.guestCount,
            guestLabel: r.guestLabel,
            featureIcon: r.featureIcon,
            featureLabel: r.featureLabel,
            capacityLabel: r.capacityLabel,
            blurb: r.blurb,
          },
        });
      }
    });

    return Response.json({
      ok: true,
      message: "Seed complete. Resources are available and all slots are free (no active holds/bookings).",
      resourcesSeeded: CATALOG_RESOURCES.length,
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
