import { notFound, redirect } from "next/navigation";

import { LobbyView } from "@/app/setup/lobby/[id]/lobby-view";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Waiting room: share the join code, watch seats fill, host deals the game. */
export default async function LobbyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await currentUserId();
  if (!userId) redirect(`/login?next=/setup/lobby/${id}`);

  const game = await prisma.game.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      joinCode: true,
      status: true,
      maxPlayers: true,
      openHoldings: true,
      hostId: true,
      players: {
        orderBy: { seat: "asc" },
        select: {
          id: true,
          name: true,
          initials: true,
          accent: true,
          seat: true,
          isBanker: true,
          userId: true,
        },
      },
    },
  });
  if (!game) notFound();
  if (!game.players.some((player) => player.userId === userId)) {
    redirect("/games");
  }
  if (game.status === "IN_PROGRESS") redirect("/game");

  return (
    <LobbyView
      game={{
        id: game.id,
        name: game.name,
        joinCode: game.joinCode,
        status: game.status,
        maxPlayers: game.maxPlayers,
        openHoldings: game.openHoldings,
        isHost: game.hostId === userId,
      }}
      players={game.players.map((player) => ({
        id: player.id,
        name: player.name,
        initials: player.initials,
        accent: player.accent,
        seat: player.seat,
        isBanker: player.isBanker,
        isMe: player.userId === userId,
      }))}
    />
  );
}
