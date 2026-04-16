import { prisma } from "@/lib/prisma";
import { toResourcePublicDto } from "@/lib/catalog/dto";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";
import { ResourceKind } from "@prisma/client";
import { z } from "zod";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  kind: z.nativeEnum(ResourceKind).optional(),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = querySchema.safeParse({
      kind: url.searchParams.get("kind") ?? undefined,
    });
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid query.", { details: parsed.error.flatten() });
    }

    const where = {
      isActive: true,
      ...(parsed.data.kind ? { kind: parsed.data.kind } : {}),
    };

    const rows = await prisma.resource.findMany({
      where,
      orderBy: [{ kind: "asc" }, { name: "asc" }],
    });

    return Response.json({
      ok: true,
      resources: rows.map(toResourcePublicDto),
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
