import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { sessionAllowsAdmin } from "@/lib/auth/admin-access";
import { prisma } from "@/lib/prisma";
import { toResourcePublicDto } from "@/lib/catalog/dto";
import { adminResourceCreateSchema } from "@/lib/catalog/admin-schemas";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await auth();
  if (!sessionAllowsAdmin(session)) {
    return { ok: false as const, response: jsonError(403, "FORBIDDEN", "Admin access required.") };
  }
  return { ok: true as const, session };
}

export async function GET(request: Request) {
  try {
    const gate = await requireAdmin();
    if (!gate.ok) return gate.response;

    const rows = await prisma.resource.findMany({ orderBy: [{ kind: "asc" }, { name: "asc" }] });
    return Response.json({ ok: true, resources: rows.map(toResourcePublicDto) });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}

export async function POST(request: Request) {
  try {
    const gate = await requireAdmin();
    if (!gate.ok) return gate.response;

    const body = (await request.json()) as unknown;
    const parsed = adminResourceCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid body.", { details: parsed.error.flatten() });
    }

    const data = parsed.data;
    const metadata = (data.metadata ?? {}) as Prisma.InputJsonValue;

    const created = await prisma.resource.create({
      data: {
        id: data.id,
        kind: data.kind,
        slug: data.slug ?? data.id,
        name: data.name,
        description: data.description ?? null,
        imageUrl: data.imageUrl,
        imageAlt: data.imageAlt,
        basePrice: data.basePrice,
        priceUnit: data.priceUnit,
        status: data.status ?? "AVAILABLE",
        isActive: data.isActive ?? true,
        metadata,
        tier: data.tier ?? null,
        guestCount: data.guestCount ?? null,
        guestLabel: data.guestLabel ?? null,
        featureIcon: data.featureIcon ?? null,
        featureLabel: data.featureLabel ?? null,
        capacityLabel: data.capacityLabel ?? null,
        blurb: data.blurb ?? null,
      },
    });

    return Response.json({ ok: true, resource: toResourcePublicDto(created) }, { status: 201 });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
