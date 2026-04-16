import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { sessionAllowsAdmin } from "@/lib/auth/admin-access";
import { prisma } from "@/lib/prisma";
import { toResourcePublicDto } from "@/lib/catalog/dto";
import { adminResourcePatchSchema } from "@/lib/catalog/admin-schemas";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function requireAdmin() {
  const session = await auth();
  if (!sessionAllowsAdmin(session)) {
    return { ok: false as const, response: jsonError(403, "FORBIDDEN", "Admin access required.") };
  }
  return { ok: true as const, session };
}

export async function PATCH(request: Request, ctx: Params) {
  try {
    const gate = await requireAdmin();
    if (!gate.ok) return gate.response;

    const { id } = await ctx.params;
    const body = (await request.json()) as unknown;
    const parsed = adminResourcePatchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid body.", { details: parsed.error.flatten() });
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return jsonError(400, "VALIDATION_ERROR", "No fields to update.");
    }

    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) {
      return jsonError(404, "NOT_FOUND", "Resource not found.");
    }

    const update: Prisma.ResourceUpdateInput = {};
    if (data.kind !== undefined) update.kind = data.kind;
    if (data.slug !== undefined) update.slug = data.slug;
    if (data.name !== undefined) update.name = data.name;
    if (data.description !== undefined) update.description = data.description;
    if (data.imageUrl !== undefined) update.imageUrl = data.imageUrl;
    if (data.imageAlt !== undefined) update.imageAlt = data.imageAlt;
    if (data.basePrice !== undefined) update.basePrice = data.basePrice;
    if (data.priceUnit !== undefined) update.priceUnit = data.priceUnit;
    if (data.status !== undefined) update.status = data.status;
    if (data.isActive !== undefined) update.isActive = data.isActive;
    if (data.metadata !== undefined) update.metadata = data.metadata as Prisma.InputJsonValue;
    if (data.tier !== undefined) update.tier = data.tier;
    if (data.guestCount !== undefined) update.guestCount = data.guestCount;
    if (data.guestLabel !== undefined) update.guestLabel = data.guestLabel;
    if (data.featureIcon !== undefined) update.featureIcon = data.featureIcon;
    if (data.featureLabel !== undefined) update.featureLabel = data.featureLabel;
    if (data.capacityLabel !== undefined) update.capacityLabel = data.capacityLabel;
    if (data.blurb !== undefined) update.blurb = data.blurb;

    const updated = await prisma.resource.update({ where: { id }, data: update });
    return Response.json({ ok: true, resource: toResourcePublicDto(updated) });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}

export async function DELETE(request: Request, ctx: Params) {
  try {
    const gate = await requireAdmin();
    if (!gate.ok) return gate.response;

    const { id } = await ctx.params;
    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) {
      return jsonError(404, "NOT_FOUND", "Resource not found.");
    }

    await prisma.resource.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
