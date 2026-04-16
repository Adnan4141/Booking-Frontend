import { prisma } from "@/lib/prisma";
import { toResourcePublicDto } from "@/lib/catalog/dto";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Params) {
  try {
    const { id } = await ctx.params;
    const r = await prisma.resource.findFirst({ where: { id, isActive: true } });
    if (!r) {
      return jsonError(404, "NOT_FOUND", "Resource not found.");
    }

    return Response.json({ ok: true, resource: toResourcePublicDto(r) });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
