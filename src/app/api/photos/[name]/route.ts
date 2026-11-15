import { isPhotoPublic } from "@/lib/obstacles";
import { isPhotoName, readPhoto } from "@/lib/photos";

// Photos live outside public/ and are only served for obstacles that are not hidden by moderation
export async function GET(_request: Request, context: RouteContext<"/api/photos/[name]">) {
  const { name } = await context.params;
  if (!isPhotoName(name) || !(await isPhotoPublic(name))) {
    return new Response("Not found", { status: 404 });
  }

  const data = await readPhoto(name);
  if (!data) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
