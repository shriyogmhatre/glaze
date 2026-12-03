import { internalAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { components } from "./_generated/api";
import { v } from "convex/values";

// Only an authenticated Convex project operator can invoke this internal action.
// Creates a short-lived setup link so the administrator chooses their own
// password. No plaintext password is returned or supplied through CLI arguments.
export const createAdmin = internalAction({
  args: { email: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const name = args.name.trim();
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !name ||
      name.length > 100
    )
      throw new Error("Provide a valid admin email and name.");
    const existing = await ctx.runQuery(components.betterAuth.adapter.findOne, {
      model: "user",
      where: [{ field: "email", value: email }],
    });
    let id = existing?._id;
    if (!id) {
      const password = crypto.randomUUID() + crypto.randomUUID();
      const result = await createAuth(ctx, {
        provisioning: true,
      }).api.signUpEmail({ body: { name, email, password } });
      id = result.user.id;
    }
    const user = await authComponent.getAnyUserById(ctx, id);
    if (!user) throw new Error("The admin account could not be created.");
    let activationUrl = "";
    const setupAuth = createAuth(ctx, {
      resetDelivery: async ({ token }) => {
        const url = new URL("/admin/reset-password", process.env.SITE_URL);
        url.searchParams.set("token", token);
        activationUrl = url.href;
      },
    });
    await setupAuth.api.requestPasswordReset({
      body: {
        email,
        redirectTo: new URL("/admin/reset-password", process.env.SITE_URL).href,
      },
    });
    if (!activationUrl) throw new Error("The setup link could not be created.");
    return {
      userId: user._id,
      activationUrl,
      expiresInMinutes: 30,
      nextStep:
        "Add this userId to ADMIN_SUBJECTS. Give the setup link only to the intended administrator.",
    };
  },
});
