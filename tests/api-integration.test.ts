import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

let activeSessionToken: string | undefined = undefined;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "olympics-test-"));
const tmpDbPath = path.join(tmpDir, "db.json");

// Mock next/headers cookies() so route handlers read our test session cookie
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === SESSION_COOKIE_NAME && activeSessionToken
        ? { name, value: activeSessionToken }
        : undefined,
  }),
}));

describe("API integration flow", () => {
  beforeAll(() => {
    process.env.OLYMPICS_DB_PATH = tmpDbPath;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    delete process.env.OLYMPICS_DB_PATH;
  });

  it("allows passwordless participant registration, blocks admin impersonation, and enforces profile isolation", async () => {
    const { POST: participantPost } = await import(
      "@/app/api/auth/participant/route"
    );
    const { PATCH: patchParticipant } = await import(
      "@/app/api/participants/[id]/route"
    );

    // 1. Attempt to impersonate Johannes W without password -> 403
    const impersonateRes = await participantPost(
      new Request("http://localhost/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "johannes w" }),
      })
    );
    expect(impersonateRes.status).toBe(403);
    const impersonateData = await impersonateRes.json();
    expect(impersonateData.isAdminAccount).toBe(true);

    // 2. Register normal participant "Sofía Arias" with just a name
    const joinRes = await participantPost(
      new Request("http://localhost/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Sofía Arias", delegationId: "del-01" }),
      })
    );
    expect(joinRes.status).toBe(200);
    const joinData = await joinRes.json();
    expect(joinData.isNew).toBe(true);
    expect(joinData.participant.name).toBe("Sofía Arias");
    expect(joinData.participant.delegationId).toBe("del-01");

    // 3. Re-login case/accent-insensitively with null delegation & default ageGroup preserves existing profile
    const reloginRes = await participantPost(
      new Request("http://localhost/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "sofia arias",
          delegationId: null,
          ageGroup: "nino",
        }),
      })
    );
    const reloginData = await reloginRes.json();
    expect(reloginData.isNew).toBe(false);
    expect(reloginData.participant.id).toBe(joinData.participant.id);
    expect(reloginData.participant.delegationId).toBe("del-01");
    expect(reloginData.participant.ageGroup).toBe("adulto");

    // 4. Register second participant "Mateo"
    const mateoRes = await participantPost(
      new Request("http://localhost/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Mateo", ageGroup: "nino" }),
      })
    );
    const mateoData = await mateoRes.json();

    // 5. Sofía updates her own disciplines -> 200
    activeSessionToken = signSessionToken({
      userId: joinData.participant.id,
      name: joinData.participant.name,
      role: "participant",
    });

    const selfUpdateRes = await patchParticipant(
      new Request(`http://localhost/api/participants/${joinData.participant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disciplineIds: ["carrera-3km", "padel"] }),
      }),
      { params: Promise.resolve({ id: joinData.participant.id }) }
    );
    expect(selfUpdateRes.status).toBe(200);
    const selfUpdateData = await selfUpdateRes.json();
    expect(selfUpdateData.participant.disciplineIds).toEqual([
      "carrera-3km",
      "padel",
    ]);

    // 6. Sofía tries to edit Mateo -> 403
    const crossUpdateRes = await patchParticipant(
      new Request(`http://localhost/api/participants/${mateoData.participant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delegationId: "del-02" }),
      }),
      { params: Promise.resolve({ id: mateoData.participant.id }) }
    );
    expect(crossUpdateRes.status).toBe(403);
  });

  it("authenticates Johannes W as admin, rejects unauthorized admin calls, and updates live standings", async () => {
    const { POST: adminLogin } = await import("@/app/api/auth/admin/route");
    const { POST: awardMedal, DELETE: deleteMedal } = await import(
      "@/app/api/admin/results/route"
    );
    const { GET: getState } = await import("@/app/api/state/route");
    const { POST: createAdmin } = await import("@/app/api/admin/admins/route");

    // 1. Unauthenticated call to award medal -> 401
    activeSessionToken = undefined;
    const unauthRes = await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "100-metros",
          delegationId: "del-01",
          medal: "gold",
        }),
      })
    );
    expect(unauthRes.status).toBe(401);

    // 2. Wrong password for Johannes W -> 401
    const badLogin = await adminLogin(
      new Request("http://localhost/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Johannes W", password: "wrong" }),
      })
    );
    expect(badLogin.status).toBe(401);

    // 3. Correct credentials for Johannes W -> 200
    const goodLogin = await adminLogin(
      new Request("http://localhost/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Johannes W",
          password: "Administrator101!@#",
        }),
      })
    );
    expect(goodLogin.status).toBe(200);
    const loginData = await goodLogin.json();
    expect(loginData.user.role).toBe("admin");
    expect(loginData.user.name).toBe("Johannes W");

    activeSessionToken = signSessionToken({
      userId: loginData.user.userId,
      name: loginData.user.name,
      role: "admin",
    });

    // 4. Award Gold to del-05 in 100-metros
    const awardRes = await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "100-metros",
          delegationId: "del-05",
          medal: "gold",
          scoreLabel: "11.8s",
        }),
      })
    );
    expect(awardRes.status).toBe(201);
    const awardData = await awardRes.json();

    // 5. Public state reflects del-05 in 1st place and does NOT leak admin hashes
    const stateRes = await getState();
    const state = await stateRes.json();
    expect(state.admins).toBeUndefined();
    expect(state.standings[0].delegation.id).toBe("del-05");
    expect(state.standings[0].gold).toBe(1);
    expect(state.standings[0].prizeMxn).toBe(100);

    // 6. Create a second admin account and verify it can log in
    const newAdminRes = await createAdmin(
      new Request("http://localhost/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Coordinador Arias",
          password: "Malinalco2026!Secure",
        }),
      })
    );
    expect(newAdminRes.status).toBe(201);

    const secondLogin = await adminLogin(
      new Request("http://localhost/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Coordinador Arias",
          password: "Malinalco2026!Secure",
        }),
      })
    );
    expect(secondLogin.status).toBe(200);

    // 7. Delete medal restores standings
    const delRes = await deleteMedal(
      new Request(
        `http://localhost/api/admin/results?id=${awardData.award.id}`,
        { method: "DELETE" }
      )
    );
    expect(delRes.status).toBe(200);
    const afterState = await (await getState()).json();
    expect(afterState.medalAwards).toHaveLength(0);

    // 8. Bracket API rejects invalid winnerId not playing in the match
    const { POST: genBracket, PATCH: patchBracket } = await import(
      "@/app/api/admin/brackets/route"
    );
    const brRes = await genBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disciplineId: "futbol", shuffle: false }),
      })
    );
    expect(brRes.status).toBe(201);
    const brData = await brRes.json();
    const p1 = brData.bracket.matches[0];

    const badWinnerRes = await patchBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "futbol",
          matchId: p1.id,
          winnerId: "del-11", // not in p1
        }),
      })
    );
    expect(badWinnerRes.status).toBe(400);

    // 9. Admin cannot rename a participant to collide with an admin name
    const { PATCH: patchParticipant, DELETE: deleteParticipant } = await import(
      "@/app/api/participants/[id]/route"
    );
    const existingParticipant = afterState.participants[0];
    const collideRes = await patchParticipant(
      new Request(`http://localhost/api/participants/${existingParticipant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Johannes W" }),
      }),
      { params: Promise.resolve({ id: existingParticipant.id }) }
    );
    expect(collideRes.status).toBe(409);

    // 10. Creating an admin with an existing participant name -> 409
    const adminCollideRes = await createAdmin(
      new Request("http://localhost/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Conchita",
          password: "Malinalco2026!Secure",
        }),
      })
    );
    expect(adminCollideRes.status).toBe(409);

    // 11. Awarding a medal with duplicate participantIds deduplicates recipients & MXN
    const dupAwardRes = await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "100-metros",
          delegationId: "del-02",
          medal: "gold",
          participantIds: [existingParticipant.id, existingParticipant.id],
        }),
      })
    );
    expect(dupAwardRes.status).toBe(201);
    const dupAwardData = await dupAwardRes.json();
    expect(dupAwardData.award.participantIds).toEqual([existingParticipant.id]);
    const afterDupState = await (await getState()).json();
    const del02Row = afterDupState.standings.find(
      (s: { delegation: { id: string } }) => s.delegation.id === "del-02"
    );
    expect(del02Row.prizeMxn).toBe(100);

    // 12. Generating a bracket for a non-bracket discipline -> 400
    const nonBracketRes = await genBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disciplineId: "carrera-3km", shuffle: true }),
      })
    );
    expect(nonBracketRes.status).toBe(400);

    // 13. Captaincy single-captain & reset invariants on delegation
    const pA = afterState.participants[0];
    const pB = afterState.participants[1];
    await patchParticipant(
      new Request(`http://localhost/api/participants/${pA.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delegationId: "del-03", isCaptain: true }),
      }),
      { params: Promise.resolve({ id: pA.id }) }
    );
    await patchParticipant(
      new Request(`http://localhost/api/participants/${pB.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delegationId: "del-03", isCaptain: true }),
      }),
      { params: Promise.resolve({ id: pB.id }) }
    );
    let capState = await (await getState()).json();
    expect(
      capState.participants.find((p: { id: string }) => p.id === pA.id).isCaptain
    ).toBe(false);
    expect(
      capState.participants.find((p: { id: string }) => p.id === pB.id).isCaptain
    ).toBe(true);
    expect(
      capState.delegations.find((d: { id: string }) => d.id === "del-03")
        .captainName
    ).toBe(pB.name);

    await deleteParticipant(
      new Request(`http://localhost/api/participants/${pB.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: pB.id }) }
    );
    capState = await (await getState()).json();
    expect(
      capState.delegations.find((d: { id: string }) => d.id === "del-03")
        .captainName
    ).toBe("Por sortear (Draft)");

    // 14. Admin can create & delete delegations, create participants & auto-assign, build 8-team brackets, and manage admins safely
    const {
      POST: createDelegation,
      DELETE: deleteDelegation,
    } = await import("@/app/api/admin/delegations/route");
    const {
      POST: adminCreateParticipant,
      PATCH: adminBulkParticipants,
    } = await import("@/app/api/admin/participants/route");
    const { DELETE: deleteBracket } = await import(
      "@/app/api/admin/brackets/route"
    );
    const { DELETE: deleteAdmin } = await import(
      "@/app/api/admin/admins/route"
    );

    const newDelRes = await createDelegation(
      new Request("http://localhost/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Colibríes Dorados",
          shortName: "COL",
          color: "#006847",
          paliacateName: "Verde Esmeralda",
          flagEmoji: "🐦",
          capacity: 7,
        }),
      })
    );
    expect(newDelRes.status).toBe(201);
    const newDelData = await newDelRes.json();

    const adminAddPartRes = await adminCreateParticipant(
      new Request("http://localhost/api/admin/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Nuevo Jugador Admin",
          ageGroup: "nino",
        }),
      })
    );
    expect(adminAddPartRes.status).toBe(201);

    const autoAssignRes = await adminBulkParticipants(
      new Request("http://localhost/api/admin/participants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auto-assign" }),
      })
    );
    expect(autoAssignRes.status).toBe(200);
    const autoData = await autoAssignRes.json();
    expect(autoData.assignedCount).toBeGreaterThan(0);

    // Custom 8-team bracket + delete bracket
    const eightBracketRes = await genBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "dardos",
          delegationIds: capState.delegations.slice(0, 8).map((d: { id: string }) => d.id),
          shuffle: false,
        }),
      })
    );
    expect(eightBracketRes.status).toBe(201);
    const eightBracketData = await eightBracketRes.json();
    expect(eightBracketData.bracket.matches).toHaveLength(8);

    const delBracketRes = await deleteBracket(
      new Request("http://localhost/api/admin/brackets?disciplineId=dardos", {
        method: "DELETE",
      })
    );
    expect(delBracketRes.status).toBe(200);

    const delDelegationRes = await deleteDelegation(
      new Request(
        `http://localhost/api/admin/delegations?id=${newDelData.delegation.id}`,
        { method: "DELETE" }
      )
    );
    expect(delDelegationRes.status).toBe(200);

    // Self-delete admin -> 400; deleting another admin -> 200
    const selfDelAdminRes = await deleteAdmin(
      new Request(
        `http://localhost/api/admin/admins?id=${loginData.user.userId}`,
        { method: "DELETE" }
      )
    );
    expect(selfDelAdminRes.status).toBe(400);

    const createdAdminId = (await newAdminRes.json()).admin.id;
    const otherDelAdminRes = await deleteAdmin(
      new Request(
        `http://localhost/api/admin/admins?id=${createdAdminId}`,
        { method: "DELETE" }
      )
    );
    expect(otherDelAdminRes.status).toBe(200);
  });
});
