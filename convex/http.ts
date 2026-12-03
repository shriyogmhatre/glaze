import { httpRouter } from "convex/server";
import { authComponent, createAuth } from "./auth";
const http = httpRouter();
authComponent.registerRoutesLazy(http, (ctx) => createAuth(ctx));
export default http;
