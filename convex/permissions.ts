import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { getSessionUser } from "./auth";

export async function isAdmin(ctx: QueryCtx | MutationCtx) {
  const user = await getSessionUser(ctx);
  const allowed = (process.env.ADMIN_SUBJECTS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return user && allowed.includes(user._id) ? user._id : null;
}
export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const subject = await isAdmin(ctx);
  if (!subject)
    throw new ConvexError("You do not have permission to manage this store.");
  return subject;
}
export function assertText(value: string, label: string, max = 200) {
  if (!value.trim() || value.length > max)
    throw new ConvexError(
      `${label} is required and must be at most ${max} characters.`,
    );
}
