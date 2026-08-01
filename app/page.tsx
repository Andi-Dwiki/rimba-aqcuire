import { HomeView } from "@/app/home-view";
import { currentUserId } from "@/lib/auth";
import { getShowcaseBoard } from "@/lib/server/showcase";

export const dynamic = "force-dynamic";

/**
 * Landing page. The hero board is a real table: your most recent one when
 * signed in, otherwise the seeded demo table.
 */
export default async function HomePage() {
  const userId = await currentUserId();
  const showcase = await getShowcaseBoard(userId);
  return <HomeView showcase={showcase} />;
}
