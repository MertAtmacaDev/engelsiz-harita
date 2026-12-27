import { isPhotoPublic } from "@/lib/obstacles";
import { isPhotoName, readPhoto } from "@/lib/photos";
import { getCurrentUser } from "@/lib/session";

// Photos live outside public/. A photo of an obstacle hidden by moderation is only served to admins.
export async function GET(_request: Request, context: RouteContext<"/api/photos/[name]">) {
  const { name } = await context.params;
  if (!isPhotoName(name)) return new Response("Not found", { status: 404 });

  const isPublic = await isPhotoPublic(name);
  if (!isPublic && (await getCurrentUser())?.role !== "admin") {
    return new Response("Not found", { status: 404 });
  }

  const data = await readPhoto(name);
  if (!data) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
