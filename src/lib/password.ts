import { createHash } from "crypto";

export function normalizePassword(password: string): string {
  if (Buffer.byteLength(password, "utf8") <= 72) {
    return password;
  }

  return `sha256:${createHash("sha256")
    .update(password)
    .digest("base64")}`;
}
