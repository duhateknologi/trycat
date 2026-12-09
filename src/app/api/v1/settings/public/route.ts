import { getPublicSettings } from "@/server/settings/service";

export async function GET() {
  const body = { success: true, message: "ok", data: await getPublicSettings(), errors: null };
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=60" } });
}
