import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** 32 random bytes, URL-safe. Used in the "manage my booking" link. */
export function generateManageToken(): string {
  return randomBytes(32).toString("base64url");
}

function key(): Buffer | null {
  const raw = process.env.BOOKING_TOKEN_KEY;
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}

/**
 * Encrypts the token (AES-256-GCM) so later emails (confirmation by the owner,
 * reminder) can include the management link. Returns null if no key is set.
 */
export function encryptToken(token: string): string | null {
  const k = key();
  if (!k) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const enc = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${enc.toString("base64url")}`;
}

export function decryptToken(payload: string | null | undefined): string | null {
  const k = key();
  if (!k || !payload) return null;
  try {
    const [v, iv, tag, data] = payload.split(".");
    if (v !== "v1") return null;
    const decipher = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
