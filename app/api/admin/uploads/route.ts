import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { auth } from "@/auth";
import { sessionAllowsAdmin } from "@/lib/auth/admin-access";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Map<string, string>([
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
  ["image/avif", ".avif"],
  ["image/svg+xml", ".svg"],
]);

async function requireAdmin() {
  const session = await auth();
  if (!sessionAllowsAdmin(session)) {
    return { ok: false as const, response: jsonError(403, "FORBIDDEN", "Admin access required.") };
  }
  return { ok: true as const, session };
}

export async function POST(request: Request) {
  try {
    const gate = await requireAdmin();
    if (!gate.ok) return gate.response;

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError(400, "VALIDATION_ERROR", "Upload a file under the `file` field.");
    }

    if (file.size <= 0) {
      return jsonError(400, "VALIDATION_ERROR", "Uploaded file is empty.");
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return jsonError(413, "PAYLOAD_TOO_LARGE", "Image must be 5 MB or smaller.");
    }

    const extension = ALLOWED_TYPES.get(file.type);
    if (!extension) {
      return jsonError(400, "VALIDATION_ERROR", "Unsupported file type. Upload png, jpg, webp, gif, avif, or svg.");
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const fileName = `${Date.now()}-${randomUUID()}${extension}`;
    const targetPath = path.join(uploadsDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(targetPath, buffer);

    return Response.json({ ok: true, path: `/uploads/${fileName}` }, { status: 201 });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}