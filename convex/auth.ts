import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import authConfig from "./auth.config";

export const authComponent = createClient<DataModel>(components.betterAuth);

// The override is used only by an internal Convex provisioning action.
// HTTP requests always use the default, which disables public registration.
type ResetDelivery = (data: {
  user: { email: string };
  url: string;
  token: string;
}) => Promise<void>;
export function createAuth(
  ctx: GenericCtx<DataModel>,
  options: { provisioning?: boolean; resetDelivery?: ResetDelivery } = {},
) {
  const siteUrl = process.env.SITE_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!siteUrl || !secret || secret.length < 32) {
    throw new Error(
      "Set SITE_URL and a BETTER_AUTH_SECRET of at least 32 characters in this Convex deployment.",
    );
  }
  const canSendEmail = Boolean(
    process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM,
  );
  return betterAuth({
    appName: "Glazee Studio",
    baseURL: siteUrl,
    secret,
    trustedOrigins: [siteUrl],
    database: authComponent.adapter(ctx),
    advanced: { disableOriginCheck: false, disableCSRFCheck: false },
    emailAndPassword: {
      enabled: true,
      disableSignUp: !options.provisioning,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 1800,
      revokeSessionsOnPasswordReset: true,
      ...(options.resetDelivery
        ? { sendResetPassword: options.resetDelivery }
        : canSendEmail
          ? {
              sendResetPassword: async ({
                user,
                url,
              }: {
                user: { email: string };
                url: string;
              }) => {
                const response = await fetch("https://api.resend.com/emails", {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    from: process.env.AUTH_EMAIL_FROM,
                    to: [user.email],
                    subject: "Reset your Glazee Studio password",
                    text: `Reset your Glazee Studio password using this link:\n\n${url}\n\nThis link expires in 30 minutes. If you did not request it, you can ignore this email.`,
                  }),
                  signal: AbortSignal.timeout(15000),
                });
                if (!response.ok)
                  throw new Error(
                    "Password reset email could not be sent. Please try again later.",
                  );
              },
            }
          : {}),
    },
    session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 60 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 20,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    plugins: [convex({ authConfig })],
  });
}
export async function getSessionUser(ctx: GenericCtx<DataModel>) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity || typeof identity.sessionId !== "string") return null;
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) return null;
  // Bind the live session to its user as well as checking expiry/revocation.
  const session = await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "session",
    where: [
      { field: "_id", value: identity.sessionId },
      { field: "userId", value: user._id },
    ],
  });
  return session ? user : null;
}
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getSessionUser(ctx);
    return user ? { id: user._id, name: user.name, email: user.email } : null;
  },
});
export const capabilities = query({
  args: {},
  handler: async () => ({
    passwordReset: Boolean(
      process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM,
    ),
  }),
});
