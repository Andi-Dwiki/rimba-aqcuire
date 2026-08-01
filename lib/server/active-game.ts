import { prisma } from "@/lib/prisma";

/**
 * Which table does `/game` mean for this user?
 *
 * Priority:
 *   1. An explicit `?g=` — used by every link on /games.
 *   2. A running game where it is currently their turn.
 *   3. The most recently active running game.
 *   4. A lobby they are waiting in, then a finished game.
 *
 * Without this, a user seated at several tables always landed on whichever row
 * was touched last, which could be an empty lobby rather than the live game.
 */
export async function resolveGameForUser(userId: string, requestedId?: string) {
  if (requestedId) {
    const seat = await prisma.player.findFirst({
      where: { userId, gameId: requestedId },
      select: { gameId: true, game: { select: { status: true } } },
    });
    if (seat) return { gameId: seat.gameId, status: seat.game.status };
  }

  const myTurn = await prisma.game.findFirst({
    where: {
      status: "IN_PROGRESS",
      players: { some: { userId } },
      currentPlayer: { userId },
    },
    orderBy: { updatedAt: "desc" },
    select: { id: true, status: true },
  });
  if (myTurn) return { gameId: myTurn.id, status: myTurn.status };

  for (const status of ["IN_PROGRESS", "LOBBY", "COMPLETED"] as const) {
    const game = await prisma.game.findFirst({
      where: { status, players: { some: { userId } } },
      orderBy: { updatedAt: "desc" },
      select: { id: true, status: true },
    });
    if (game) return { gameId: game.id, status: game.status };
  }
  return null;
}
