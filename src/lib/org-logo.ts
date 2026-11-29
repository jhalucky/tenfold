import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 1_000_000;
const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function saveOrgLogo(
  organizationId: string,
  file: File,
): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) {
    throw new Error("Logo must be a PNG, JPEG, or WebP image");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Logo must be 1 MB or smaller");
  }
  const dir = path.join(process.cwd(), "public", "uploads", "orgs");
  await mkdir(dir, { recursive: true });
  const relative = `/uploads/orgs/${organizationId}.${ext}`;
  const absolute = path.join(process.cwd(), "public", relative);
  await writeFile(absolute, Buffer.from(await file.arrayBuffer()));
  return relative;
}

export async function removeOrgLogoFile(logoPath: string | null | undefined) {
  if (!logoPath || !logoPath.startsWith("/uploads/orgs/")) {
    return;
  }
  const absolute = path.join(process.cwd(), "public", logoPath);
  try {
    await unlink(absolute);
  } catch {
    // Missing files are fine when replacing or deleting a logo.
  }
}
