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

    const [payload, sig] = token.split(".");
    const badSig = sig.slice(0, -1) + (sig.endsWith("A") ? "B" : "A");
    expect(verifySessionToken(`${payload}.${badSig}`)).toBeNull();

    const fakePayload = Buffer.from(
      JSON.stringify({
        userId: "admin-johannes-w",
        name: "Hacker",
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
    ).toString("base64url");
    expect(verifySessionToken(`${fakePayload}.${sig}`)).toBeNull();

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

  it("seeds all 60 assigned participants across Teams 1–8 with no name or admin collisions", () => {
    const db = createInitialDatabase();
    expect(db.version).toBe(2);
    expect(db.delegations).toHaveLength(8);
    expect(db.disciplines).toHaveLength(16);
    expect(db.brackets).toHaveLength(5);
    expect(db.participants).toHaveLength(60);

    const expectedCounts: Record<string, number> = {
      "team-1": 7,
      "team-2": 8,
      "team-3": 8,
      "team-4": 7,
      "team-5": 7,
      "team-6": 8,
      "team-7": 7,
      "team-8": 8,
    };

    for (const [teamId, count] of Object.entries(expectedCounts)) {
      expect(
        db.participants.filter((p) => p.delegationId === teamId)
      ).toHaveLength(count);
    }

    const names = db.participants.map((p) => p.name);
    for (const required of [
      "Johannes",
      "Luis",
      "Luis Pacheco",
      "Paulina Gonz.",
      "Paulina",
      "Dana",
      "Mathias",
      "Gabriel",
      "Gabriela",
      "Conchita",
      "Ritina",
      "Griselda",
      "Fa",
      "Juan-Chano",
      "Paloma",
      "Eduardo",
      "Héctor",
    ]) {
      expect(names).toContain(required);
    }

    const normalizedParticipants = new Set(
      db.participants.map((p) => p.normalizedName)
    );
    expect(normalizedParticipants.size).toBe(60);

    for (const admin of db.admins) {
      expect(normalizedParticipants.has(admin.normalizedName)).toBe(false);
    }
  });
});
