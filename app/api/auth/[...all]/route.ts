import { getAuthHandler } from "@/lib/auth-server";
async function handle(request: Request) {
  const handler = getAuthHandler();
  if (!handler)
    return Response.json(
      {
        code: "AUTH_NOT_CONFIGURED",
        message: "Connect your Convex deployment to enable studio sign-in.",
      },
      { status: 503 },
    );
  try {
    return await handler[request.method === "GET" ? "GET" : "POST"](request);
  } catch {
    return Response.json(
      {
        code: "AUTH_UNAVAILABLE",
        message: "The studio could not connect. Please try again.",
      },
      { status: 503 },
    );
  }
}
export const GET = handle;
export const POST = handle;
