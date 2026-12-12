import { describe, expect, it } from "vitest";
import {
  getSessionCookieOptions,
  hashPassword,
  normalizeName,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import { createInitialDatabase } from "@/lib/seed-data";

describe("auth utilities", () => {
  it("normalizes Spanish names consistently", () => {
    expect(normalizeName("  Sofía   Arias  ")).toBe("sofia arias");
    expect(normalizeName("JOHANNES W")).toBe("johannes w");
    expect(normalizeName("José Ángel")).toBe("jose angel");
  });

  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("Administrator101!@#");
    expect(hash).toContain(":");
    expect(hash).not.toContain("Administrator101!@#");
    expect(verifyPassword("Administrator101!@#", hash)).toBe(true);
    expect(verifyPassword("administrator101!@#", hash)).toBe(false);
    expect(verifyPassword("wrong", hash)).toBe(false);
    expect(verifyPassword("Administrator101!@#", "malformed-hash")).toBe(false);
  });

  it("signs and verifies session tokens and rejects tampering or expiry", () => {
    const token = signSessionToken({
      userId: "admin-johannes-w",
      name: "Johannes W",
      role: "admin",
    });

    const verified = verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe("admin-johannes-w");
    expect(verified?.role).toBe("admin");

    // Tampered signature
    const [payload, sig] = token.split(".");
    const badSig = sig.slice(0, -1) + (sig.endsWith("A") ? "B" : "A");
    expect(verifySessionToken(`${payload}.${badSig}`)).toBeNull();

    // Tampered payload
    const fakePayload = Buffer.from(
      JSON.stringify({
        userId: "admin-johannes-w",
        name: "Hacker",
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
    ).toString("base64url");
    expect(verifySessionToken(`${fakePayload}.${sig}`)).toBeNull();

    // Expired token
    const expired = signSessionToken(
      { userId: "u1", name: "Test", role: "participant" },
      -10
    );
    expect(verifySessionToken(expired)).toBeNull();

    expect(verifySessionToken(undefined)).toBeNull();
    expect(verifySessionToken("not-a-valid-token")).toBeNull();
  });

  it("sets Secure cookie flag based on HTTPS / x-forwarded-proto rather than breaking LAN HTTP", () => {
    const httpsReq = new Request("https://olimpiadas.vercel.app/api/auth/admin");
    expect(getSessionCookieOptions(httpsReq).secure).toBe(true);

    const proxiedHttpsReq = new Request("http://internal:3000/api/auth/admin", {
      headers: { "x-forwarded-proto": "https" },
    });
    expect(getSessionCookieOptions(proxiedHttpsReq).secure).toBe(true);

    const lanHttpReq = new Request("http://192.168.1.42:3000/api/auth/participant");
    expect(getSessionCookieOptions(lanHttpReq).secure).toBe(false);
  });

  it("seeds both Johannes W and Luis A with the configured admin password", () => {
    const db = createInitialDatabase();
    const johannes = db.admins.find((a) => a.normalizedName === "johannes w");
    const luis = db.admins.find((a) => a.normalizedName === "luis a");

    expect(johannes).toBeDefined();
    expect(luis).toBeDefined();
    expect(verifyPassword("Administrator101!@#", johannes!.passwordHash)).toBe(true);
    expect(verifyPassword("Administrator101!@#", luis!.passwordHash)).toBe(true);
  });

  it("seeds all 56 confirmed participants without Dana, Matias, Gabriel, Gabriela or name collisions", () => {
    const db = createInitialDatabase();
    expect(db.participants).toHaveLength(56);

    const names = db.participants.map((p) => p.name);
    expect(names).not.toContain("Matias");
    expect(names).not.toContain("Dana");
    expect(names).not.toContain("Gabriel");
    expect(names).not.toContain("Gabriela");
    expect(names).toContain("Conchita");
    expect(names).toContain("Griselda");
    expect(names).toContain("Fa");
    expect(names).toContain("Juan - Chano");
    expect(names).toContain("Paloma");
    expect(names).toContain("Eduardo");
    expect(names).toContain("Hector");
    expect(names).toContain("Paulina 1");
    expect(names).toContain("Paulina 2");
    expect(names).toContain("Luis 1");
    expect(names).toContain("Luis 2");

    const normalizedParticipants = new Set(
      db.participants.map((p) => p.normalizedName)
    );
    expect(normalizedParticipants.size).toBe(56);

    for (const admin of db.admins) {
      expect(normalizedParticipants.has(admin.normalizedName)).toBe(false);
    }
  });
});
