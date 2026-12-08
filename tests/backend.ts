import { defineTestApp } from "convex-test";
import betterAuthTest from "@convex-dev/better-auth/test";
import schema from "../convex/schema";
import * as admin from "../convex/admin";
import * as auth from "../convex/auth";
import * as catalog from "../convex/catalog";
import * as bookings from "../convex/bookings";
import * as provisioning from "../convex/provisioning";
import * as http from "../convex/http";
import * as tutorials from "../convex/tutorials";
import * as media from "../convex/media";
import { components } from "../convex/_generated/api";

export const backend = defineTestApp({
  schema,
  components: { betterAuth: betterAuthTest },
}).defineModules({
  admin,
  auth,
  catalog,
  bookings,
  provisioning,
  http,
  tutorials,
  media,
});
export type Backend = ReturnType<typeof backend.createTest>;

export async function testSession(
  t: Backend,
  { admin = true, expiresAt = Date.now() + 3600000 } = {},
) {
  const now = Date.now();
  const user = await t.run((ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: "user",
        data: {
          name: "Test Admin",
          email: `${crypto.randomUUID()}@example.com`,
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        },
      },
    }),
  );
  const session = await t.run((ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: "session",
        data: {
          userId: user._id,
          token: crypto.randomUUID(),
          expiresAt,
          createdAt: now,
          updatedAt: now,
        },
      },
    }),
  );
  if (admin) process.env.ADMIN_SUBJECTS = user._id;
  return {
    client: t.withIdentity({ subject: user._id, sessionId: session._id }),
    userId: user._id,
    sessionId: session._id,
    token: session.token,
  };
}
