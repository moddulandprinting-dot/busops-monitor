import { createHmac, timingSafeEqual } from "node:crypto";

import { SESSION_MAX_AGE } from "./session-constants";

export { SESSION_COOKIE, SESSION_MAX_AGE } from "./session-constants";

type SessionPayload = {
  uid: number;
  exp: number;
};

const DEVELOPMENT_SECRET =
  "busops-monitor-development-secret-change-this-in-production";

function secret(): string {
  const value = process.env.AUTH_SECRET?.trim();
  if (value) return value;

  // Fallback hanya untuk development. Di production, secret statis yang
  // diketahui publik memungkinkan pemalsuan cookie sesi.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET belum diset. Isi environment variable AUTH_SECRET sebelum menjalankan aplikasi di production.",
    );
  }

  return DEVELOPMENT_SECRET;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function createSessionToken(userId: number): string {
  const payload: SessionPayload = {
    uid: userId,
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string | undefined): number | null {
  if (!token) return null;

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = sign(encoded);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;

    if (
      typeof payload.uid !== "number" ||
      typeof payload.exp !== "number" ||
      payload.exp < Date.now()
    ) {
      return null;
    }

    return payload.uid;
  } catch {
    return null;
  }
}
