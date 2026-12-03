import { v, ConvexError } from "convex/values";
import { mutation } from "./_generated/server";
import { requireAdmin, assertText } from "./permissions";
import { indiaToday } from "../lib/commerce";

export const create = mutation({
  args: {
    date: v.string(),
    time: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    notes: v.string(),
  },
  handler: async (ctx, value) => {
    const settings = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "store"))
      .unique();
    if (settings?.acceptingBookings === false)
      throw new ConvexError(
        "Trial bookings are currently paused. Please try again later.",
      );
    assertText(value.name, "Name", 100);
    value.email = value.email.trim().toLowerCase();
    const today = indiaToday();
    const lastDate = new Date(Date.now() + 90 * 86400000)
      .toISOString()
      .slice(0, 10);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
      Number.isNaN(Date.parse(value.date)) ||
      value.date <= today ||
      value.date > lastDate
    )
      throw new ConvexError(
        "Choose a date from tomorrow within the next 90 days.",
      );
    if (
      !["10:00 AM", "11:30 AM", "1:00 PM", "3:00 PM", "4:30 PM"].includes(
        value.time,
      )
    )
      throw new ConvexError("Choose an available trial time.");
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email) ||
      value.email.length > 254 ||
      !/^\+?[0-9\s-]{10,16}$/.test(value.phone) ||
      value.notes.length > 1000
    )
      throw new ConvexError("Check your email, phone number, and notes.");
    const existing = await ctx.db
      .query("bookings")
      .withIndex("by_slot", (q) =>
        q.eq("date", value.date).eq("time", value.time),
      )
      .collect();
    if (existing.some((b) => b.status !== "cancelled"))
      throw new ConvexError(
        "This time was just booked. Please choose another time.",
      );
    const recent = await ctx.db
      .query("bookings")
      .withIndex("by_email", (q) => q.eq("email", value.email))
      .collect();
    if (
      recent.filter((b) => b.status !== "cancelled" && b.date >= today)
        .length >= 2
    )
      throw new ConvexError(
        "You already have two upcoming trials. Contact the studio to make changes.",
      );
    return ctx.db.insert("bookings", { ...value, status: "pending" });
  },
});
export const updateStatus = mutation({
  args: {
    id: v.id("bookings"),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("cancelled"),
    ),
  },
  handler: async (ctx, { id, status }) => {
    await requireAdmin(ctx);
    const booking = await ctx.db.get(id);
    if (!booking) throw new ConvexError("This booking no longer exists.");
    if (status !== "cancelled") {
      const conflicts = await ctx.db
        .query("bookings")
        .withIndex("by_slot", (q) =>
          q.eq("date", booking.date).eq("time", booking.time),
        )
        .collect();
      if (conflicts.some((b) => b._id !== id && b.status !== "cancelled"))
        throw new ConvexError("This slot is already reserved.");
    }
    await ctx.db.patch(id, { status });
  },
});
