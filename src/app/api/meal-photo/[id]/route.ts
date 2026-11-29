import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireHouseholdId } from "@/lib/ownership";
import { readPhoto } from "@/lib/storage";

/**
 * Serves a meal photo, but only to people in that meal's household.
 * GET /api/meal-photo/<mealId>: we look the meal up by id AND householdId,
 * so guessing another household's meal id returns 404.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/meal-photo/[id]">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return new Response("Unauthorized", { status: 401 });
  const householdId = await requireHouseholdId(userId);

  const { id } = await params;
  const meal = await db.mealEntry.findFirst({ where: { id, householdId }, select: { photoPath: true } });
  if (!meal?.photoPath) return new Response("Not found", { status: 404 });

  const file = await readPhoto(meal.photoPath);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body, {
    headers: { "Content-Type": file.contentType, "Cache-Control": "private, max-age=3600" },
  });
}
