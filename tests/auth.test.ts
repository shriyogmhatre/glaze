import { beforeEach, describe, expect, it, vi } from "vitest";
import { components } from "../convex/_generated/api";
import { backend as app, testSession, type Backend } from "./backend";

const { api, internal } = app;
const password = "Glazee testing password 24!";
function post(t: Backend, path: string, body: object, extraHeaders = {}) {
  return t.fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3001",
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
}
async function provision(t: Backend) {
  const email = `${crypto.randomUUID()}@example.test`;
  const account = await t.action(internal.provisioning.createAdmin, {
    email,
    name: "Studio Owner",
  });
  const token = new URL(account.activationUrl).searchParams.get("token")!;
  return { ...account, email, token };
}
beforeEach(() => {
  vi.stubEnv("ADMIN_SUBJECTS", "");
});

describe("Better Auth account and session security", () => {
  it("keeps public registration closed and rejects external origins", async () => {
    const t = app.createTest();
    const body = { email: "visitor@example.test", name: "Visitor", password };
    const response = await post(t, "sign-up/email", body);
    expect(response.ok).toBe(false);
    const foreign = await post(t, "sign-in/email", body, {
      Origin: "https://untrusted.example",
    });
    expect(foreign.status).toBe(403);
  });
  it("lets an invited administrator choose a password and sign in; rejects invalid credentials and reused reset links", async () => {
    const t = app.createTest();
    const account = await provision(t);
    expect(account.userId).toBeTruthy();
    expect(account.expiresInMinutes).toBe(30);
    expect(
      (
        await post(t, "reset-password", {
          token: account.token,
          newPassword: password,
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await post(t, "reset-password", {
          token: account.token,
          newPassword: password,
        })
      ).ok,
    ).toBe(false);
    const invalid = await post(t, "sign-in/email", {
      email: account.email,
      password: "a wrong password",
    });
    expect(invalid.status).toBe(401);
    const valid = await post(t, "sign-in/email", {
      email: account.email,
      password,
    });
    expect(valid.ok).toBe(true);
    expect(valid.headers.get("set-cookie")).toContain("session_token");
    expect((await valid.json()).user.email).toBe(account.email);
    expect(
      (
        await post(t, "reset-password", {
          token: "invalid-token",
          newPassword: password,
        })
      ).ok,
    ).toBe(false);
  });
  it("blocks expired, revoked and mismatched sessions even for allowlisted users", async () => {
    const t = app.createTest();
    const expired = await testSession(t, { expiresAt: Date.now() - 1000 });
    expect(await expired.client.query(api.admin.dashboard, {})).toBeNull();
    await expect(
      expired.client.mutation(api.admin.uploadUrl, {}),
    ).rejects.toThrow("permission");
    const valid = await testSession(t);
    expect(await valid.client.query(api.admin.dashboard, {})).not.toBeNull();
    const other = await testSession(t, { admin: false });
    const mismatch = t.withIdentity({
      subject: valid.userId,
      sessionId: other.sessionId,
    });
    expect(await mismatch.query(api.auth.currentUser, {})).toBeNull();
    expect(await mismatch.query(api.admin.dashboard, {})).toBeNull();
    await t.run((ctx) =>
      ctx.runMutation(components.betterAuth.adapter.deleteOne, {
        input: {
          model: "session",
          where: [{ field: "_id", value: valid.sessionId }],
        },
      }),
    );
    expect(await valid.client.query(api.auth.currentUser, {})).toBeNull();
    await expect(
      valid.client.mutation(api.admin.uploadUrl, {}),
    ).rejects.toThrow("permission");
  });
  it("returns only account display fields and keeps email reset disabled without delivery credentials", async () => {
    const t = app.createTest();
    expect(await t.query(api.auth.currentUser, {})).toBeNull();
    const account = await testSession(t);
    expect(
      Object.keys(
        (await account.client.query(api.auth.currentUser, {}))!,
      ).sort(),
    ).toEqual(["email", "id", "name"]);
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("AUTH_EMAIL_FROM", "");
    expect(await t.query(api.auth.capabilities, {})).toEqual({
      passwordReset: false,
    });
  });
  it("revokes an existing session after a password reset", async () => {
    const t = app.createTest();
    const account = await provision(t);
    await post(t, "reset-password", {
      token: account.token,
      newPassword: password,
    });
    const login = await post(t, "sign-in/email", {
      email: account.email,
      password,
    });
    const { token } = await login.json();
    const session = await t.run((ctx) =>
      ctx.runQuery(components.betterAuth.adapter.findOne, {
        model: "session",
        where: [{ field: "token", value: token }],
      }),
    );
    process.env.ADMIN_SUBJECTS = account.userId;
    const client = t.withIdentity({
      subject: account.userId,
      sessionId: session._id,
    });
    expect(await client.query(api.admin.dashboard, {})).not.toBeNull();
    const replacement = await t.action(internal.provisioning.createAdmin, {
      email: account.email,
      name: "Studio Owner",
    });
    expect(replacement.userId).toBe(account.userId);
    await post(t, "reset-password", {
      token: new URL(replacement.activationUrl).searchParams.get("token"),
      newPassword: password + " changed",
    });
    expect(await client.query(api.admin.dashboard, {})).toBeNull();
  });
  it("throttles repeated password guesses", async () => {
    const t = app.createTest();
    for (let attempt = 0; attempt < 5; attempt++) {
      expect(
        (
          await post(t, "sign-in/email", {
            email: "missing@example.test",
            password,
          })
        ).status,
      ).toBe(401);
    }
    const response = await post(t, "sign-in/email", {
      email: "missing@example.test",
      password,
    });
    expect(response.status).toBe(429);
  });
});
