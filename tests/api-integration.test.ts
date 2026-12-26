import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

let activeSessionToken: string | undefined = undefined;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "olympics-test-"));
const tmpDbPath = path.join(tmpDir, "db.json");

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

    const joinRes = await participantPost(
      new Request("http://localhost/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Sofía Arias", delegationId: "team-1" }),
      })
    );
    expect(joinRes.status).toBe(200);
    const joinData = await joinRes.json();
    expect(joinData.isNew).toBe(true);
    expect(joinData.participant.name).toBe("Sofía Arias");
    expect(joinData.participant.delegationId).toBe("team-1");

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
    expect(reloginData.participant.delegationId).toBe("team-1");
    expect(reloginData.participant.ageGroup).toBe("adulto");

    const mateoRes = await participantPost(
      new Request("http://localhost/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Mateo", ageGroup: "nino" }),
      })
    );
    const mateoData = await mateoRes.json();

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

    const crossUpdateRes = await patchParticipant(
      new Request(`http://localhost/api/participants/${mateoData.participant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delegationId: "team-2" }),
      }),
      { params: Promise.resolve({ id: mateoData.participant.id }) }
    );
    expect(crossUpdateRes.status).toBe(403);
  });

  it("authenticates Johannes W as admin, manages points, official preset brackets, Dance Battle AI scores, and accounts", async () => {
    const { POST: adminLogin } = await import("@/app/api/auth/admin/route");
    const { POST: awardMedal, DELETE: deleteMedal } = await import(
      "@/app/api/admin/results/route"
    );
    const { GET: getState } = await import("@/app/api/state/route");
    const { POST: createAdmin, DELETE: deleteAdmin } = await import(
      "@/app/api/admin/admins/route"
    );
    const { POST: genBracket, PATCH: patchBracket, DELETE: deleteBracket } =
      await import("@/app/api/admin/brackets/route");
    const { POST: addJudgeScore, DELETE: deleteJudgeScore } = await import(
      "@/app/api/admin/judges/route"
    );

    activeSessionToken = undefined;
    const unauthRes = await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "100-metros",
          delegationId: "team-1",
          medal: "gold",
        }),
      })
    );
    expect(unauthRes.status).toBe(401);

    const badLogin = await adminLogin(
      new Request("http://localhost/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Johannes W", password: "wrong" }),
      })
    );
    expect(badLogin.status).toBe(401);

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

    activeSessionToken = signSessionToken({
      userId: loginData.user.userId,
      name: loginData.user.name,
      role: "admin",
    });

    // Award Gold to team-5 in 100-metros (100 pts)
    const awardRes = await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "100-metros",
          delegationId: "team-5",
          medal: "gold",
          scoreLabel: "11.8s",
        }),
      })
    );
    expect(awardRes.status).toBe(201);
    const awardData = await awardRes.json();

    const state = await (await getState()).json();
    expect(state.admins).toBeUndefined();
    expect(state.standings[0].delegation.id).toBe("team-5");
    expect(state.standings[0].gold).toBe(1);
    expect(state.standings[0].points).toBe(100);
    expect(state.summary.totalPointsAwarded).toBe(100);

    // Dance Battle 4-criterion AI judge score
    const judgeRes = await addJudgeScore(
      new Request("http://localhost/api/admin/judges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "dance-battle",
          delegationId: "team-1",
          judgeName: "Juez IA",
          ritmo: 9,
          creatividad: 9.5,
          tecnica: 8.5,
          espectaculo: 10,
        }),
      })
    );
    expect(judgeRes.status).toBe(201);
    const judgeData = await judgeRes.json();
    expect(judgeData.score.disciplineId).toBe("dance-battle");
    const delJudgeRes = await deleteJudgeScore(
      new Request(
        `http://localhost/api/admin/judges?id=${judgeData.score.id}`,
        { method: "DELETE" }
      )
    );
    expect(delJudgeRes.status).toBe(200);

    // Create a second admin account and verify it can log in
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
    const createdAdminId = (await newAdminRes.json()).admin.id;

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

    // Delete medal restores standings
    const delRes = await deleteMedal(
      new Request(
        `http://localhost/api/admin/results?id=${awardData.award.id}`,
        { method: "DELETE" }
      )
    );
    expect(delRes.status).toBe(200);
    const afterState = await (await getState()).json();
    expect(afterState.medalAwards).toHaveLength(0);

    // Official preset bracket API (Fútbol 4 alliances)
    const brRes = await genBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "futbol",
          useOfficialPreset: true,
        }),
      })
    );
    expect(brRes.status).toBe(201);
    const brData = await brRes.json();
    expect(brData.bracket.matches).toHaveLength(4);
    const s1 = brData.bracket.matches[0];
    expect(s1.delegationAId).toBe("futbol-azul");
    expect(s1.delegationBId).toBe("futbol-rojo");

    // Reject invalid winnerId not playing in the match
    const badWinnerRes = await patchBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "futbol",
          matchId: s1.id,
          winnerId: "futbol-verde",
        }),
      })
    );
    expect(badWinnerRes.status).toBe(400);

    // Valid Fútbol semifinal winner propagates to Final and Bronze
    const okWinnerRes = await patchBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "futbol",
          matchId: s1.id,
          winnerId: "futbol-azul",
        }),
      })
    );
    expect(okWinnerRes.status).toBe(200);
    const okBracket = (await okWinnerRes.json()).bracket;
    expect(okBracket.matches[2].delegationAId).toBe("futbol-rojo");
    expect(okBracket.matches[3].delegationAId).toBe("futbol-azul");

    // Admin cannot rename a participant to collide with an admin name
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

    // Creating an admin with an existing participant name -> 409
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

    // Deduplicate duplicate participantIds on medal award
    const dupAwardRes = await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "100-metros",
          delegationId: "team-2",
          medal: "gold",
          participantIds: [existingParticipant.id, existingParticipant.id],
        }),
      })
    );
    expect(dupAwardRes.status).toBe(201);
    const dupAwardData = await dupAwardRes.json();
    expect(dupAwardData.award.participantIds).toEqual([existingParticipant.id]);
    const afterDupState = await (await getState()).json();
    const team2Row = afterDupState.standings.find(
      (s: { delegation: { id: string } }) => s.delegation.id === "team-2"
    );
    expect(team2Row.points).toBe(100);

    // Reject bracket for non-bracket discipline
    const nonBracketRes = await genBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disciplineId: "carrera-3km", shuffle: true }),
      })
    );
    expect(nonBracketRes.status).toBe(400);

    // Captaincy single-captain & reset invariants on team-3
    const pA = afterState.participants[0];
    const pB = afterState.participants[1];
    await patchParticipant(
      new Request(`http://localhost/api/participants/${pA.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delegationId: "team-3", isCaptain: true }),
      }),
      { params: Promise.resolve({ id: pA.id }) }
    );
    await patchParticipant(
      new Request(`http://localhost/api/participants/${pB.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delegationId: "team-3", isCaptain: true }),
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
      capState.delegations.find((d: { id: string }) => d.id === "team-3")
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
      capState.delegations.find((d: { id: string }) => d.id === "team-3")
        .captainName
    ).toBe("Por nombrar");

    // Admin CRUD: delegations, participants, auto-assign, custom bracket, delete bracket, admin deletion
    const { POST: createDelegation, DELETE: deleteDelegation } = await import(
      "@/app/api/admin/delegations/route"
    );
    const { POST: adminCreateParticipant, PATCH: adminBulkParticipants } =
      await import("@/app/api/admin/participants/route");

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

    const customBracketRes = await genBracket(
      new Request("http://localhost/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "badminton",
          delegationIds: capState.delegations
            .slice(0, 8)
            .map((d: { id: string }) => d.id),
          shuffle: false,
        }),
      })
    );
    expect(customBracketRes.status).toBe(201);
    expect((await customBracketRes.json()).bracket.matches).toHaveLength(8);

    const delBracketRes = await deleteBracket(
      new Request("http://localhost/api/admin/brackets?disciplineId=badminton", {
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

    const selfDelAdminRes = await deleteAdmin(
      new Request(
        `http://localhost/api/admin/admins?id=${loginData.user.userId}`,
        { method: "DELETE" }
      )
    );
    expect(selfDelAdminRes.status).toBe(400);

    const otherDelAdminRes = await deleteAdmin(
      new Request(
        `http://localhost/api/admin/admins?id=${createdAdminId}`,
        { method: "DELETE" }
      )
    );
    expect(otherDelAdminRes.status).toBe(200);
  });

  it("supports admin backup diagnostics, manual snapshots, snapshot rollback, and public JSON restore preserving admins", async () => {
    const { GET: getBackups, POST: postBackups } = await import(
      "@/app/api/admin/backups/route"
    );
    const { GET: getState } = await import("@/app/api/state/route");
    const { POST: awardMedal } = await import("@/app/api/admin/results/route");
    const { POST: adminLogin } = await import("@/app/api/auth/admin/route");

    // 1. Unauthenticated access rejected
    activeSessionToken = undefined;
    expect((await getBackups()).status).toBe(401);

    // Sign back in as Johannes W
    const loginRes = await adminLogin(
      new Request("http://localhost/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Johannes W",
          password: "Administrator101!@#",
        }),
      })
    );
    const loginData = await loginRes.json();
    activeSessionToken = signSessionToken({
      userId: loginData.user.userId,
      name: loginData.user.name,
      role: "admin",
    });

    // 2. Diagnostics & automatic snapshots exist from earlier mutations
    const listRes = await getBackups();
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.diagnostics.isDurable).toBe(true);
    expect(listData.snapshots.length).toBeGreaterThan(0);

    // 3. Create named manual checkpoint before making a test change
    const snapRes = await postBackups(
      new Request("http://localhost/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "snapshot", label: "Checkpoint test" }),
      })
    );
    expect(snapRes.status).toBe(201);
    const snapData = await snapRes.json();
    expect(snapData.snapshot.label).toBe("Checkpoint test");

    const beforeState = await (await getState()).json();
    const beforeMedalCount = beforeState.medalAwards.length;

    // 4. Add an extra medal, then restore from snapshot -> medal count reverts
    await awardMedal(
      new Request("http://localhost/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: "slackline",
          delegationId: "team-4",
          medal: "bronze",
        }),
      })
    );
    expect((await (await getState()).json()).medalAwards.length).toBe(
      beforeMedalCount + 1
    );

    const restoreSnapRes = await postBackups(
      new Request("http://localhost/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore-snapshot",
          snapshotId: snapData.snapshot.id,
        }),
      })
    );
    expect(restoreSnapRes.status).toBe(200);
    expect((await (await getState()).json()).medalAwards.length).toBe(
      beforeMedalCount
    );

    // 5. Reject malformed JSON restore with 400
    const badJsonRes = await postBackups(
      new Request("http://localhost/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore-json",
          payload: { delegations: [] },
        }),
      })
    );
    expect(badJsonRes.status).toBe(400);

    // 6. Restore from a PublicOlympicsState export (no admins field) preserves Johannes W & Luis A
    const publicExport = await (await getState()).json();
    expect(publicExport.admins).toBeUndefined();
    publicExport.liveHeadline = "Headline restaurado desde JSON";

    const restoreJsonRes = await postBackups(
      new Request("http://localhost/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore-json",
          payload: publicExport,
        }),
      })
    );
    expect(restoreJsonRes.status).toBe(200);
    const restoredState = await (await getState()).json();
    expect(restoredState.liveHeadline).toBe("Headline restaurado desde JSON");

    // Verify both admins can still log in after public JSON restore
    for (const adminName of ["Johannes W", "Luis A"]) {
      const checkLogin = await adminLogin(
        new Request("http://localhost/api/auth/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: adminName,
            password: "Administrator101!@#",
          }),
        })
      );
      expect(checkLogin.status).toBe(200);
    }
  });
});
