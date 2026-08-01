import { redirect } from "next/navigation";

import { GamesView } from "@/app/games/games-view";
import { currentUserId } from "@/lib/auth";
import { listGamesForUser } from "@/lib/server/game-service";

export const dynamic = "force-dynamic";

/** Every table the caller has a seat at, plus the join-by-code form. */
export default async function GamesPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/login?next=/games");

  const games = await listGamesForUser(userId);

  return (
    <GamesView
      games={games.map((game) => ({
        id: game.id,
        name: game.name,
        joinCode: game.joinCode,
        status: game.status,
        round: game.round,
        maxPlayers: game.maxPlayers,
        isHost: game.hostId === userId,
        players: game.players.map((player) => ({
          id: player.id,
          name: player.name,
          initials: player.initials,
          accent: player.accent,
        })),
      }))}
    />
  );
}
