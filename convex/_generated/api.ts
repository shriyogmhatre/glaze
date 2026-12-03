import { anyApi } from "convex/server";
import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as catalog from "../catalog";
import type * as admin from "../admin";
import type * as bookings from "../bookings";
type FullApi = ApiFromModules<{
  catalog: typeof catalog;
  admin: typeof admin;
  bookings: typeof bookings;
}>;
export const api = anyApi as unknown as FilterApi<
  FullApi,
  FunctionReference<"query" | "mutation", "public">
>;
