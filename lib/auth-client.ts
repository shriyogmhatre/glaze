"use client";
import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
// The Next.js route forwards these same-origin requests to Convex.
export const authClient = createAuthClient({ plugins: [convexClient()] });
