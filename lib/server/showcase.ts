import { SAFE_SIZE, type CorpId } from "@/lib/corporations";
import { prisma } from "@/lib/prisma";

export interface ShowcaseBoard {
  round: number;
  tilesInBag: number;
  tiles: { label: string; corporationId: string | null; isHeadquarters: boolean }[];
  corporations: { id: CorpId; size: number; safe: boolean }[];
  notFounded: string[];
  isYours: boolean;
}

/**
 * The board shown on the landing page. Signed-in visitors see their own most
 * recent table; everyone else sees the seeded demo table. Only public table
 * information is returned — no names, money or racks.
 */
export async function getShowcaseBoard(
  userId: string | null,
): Promise<ShowcaseBoard | null> {
  const own = userId
    ? await prisma.game.findFirst({
        where: {
          players: { some: { userId } },
          status: { in: ["IN_PROGRESS", "COMPLETED"] },
        },
        orderBy: { updatedAt: "desc" },
        include: { tiles: true, corporations: true },
      })
    : null;

  const game =
    own ??
    (await prisma.game.findUnique({
      where: { joinCode: "SAXON1" },
      include: { tiles: true, corporations: true },
    }));

  if (!game) return null;

  const sizes = new Map<CorpId, number>();
  for (const tile of game.tiles) {
    if (tile.location === "BOARD" && tile.corporationId) {
      const id = tile.corporationId as CorpId;
      sizes.set(id, (sizes.get(id) ?? 0) + 1);
    }
  }

  return {
    round: game.round,
    tilesInBag: game.tiles.filter((tile) => tile.location === "BAG").length,
    tiles: game.tiles
      .filter((tile) => tile.location === "BOARD")
      .map((tile) => ({
        label: tile.label,
        corporationId: tile.corporationId,
        isHeadquarters: tile.isHeadquarters,
      })),
    corporations: game.corporations
      .filter((row) => row.isActive)
      .map((row) => {
        const id = row.corporationId as CorpId;
        const size = sizes.get(id) ?? 0;
        return { id, size, safe: size >= SAFE_SIZE };
      })
      .sort((a, b) => b.size - a.size),
    notFounded: game.corporations
      .filter((row) => !row.isActive)
      .map((row) => row.corporationId),
    isYours: own !== null,
  };
}
