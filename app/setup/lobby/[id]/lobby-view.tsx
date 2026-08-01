"use client";

import { Copy, Landmark, Play, RotateCcw, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { toast } from "sonner";

import { startGameAction } from "@/app/setup/actions";
import { useT } from "@/components/language-provider";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface LobbyPlayer {
  id: string;
  name: string;
  initials: string;
  accent: string;
  seat: number;
  isBanker: boolean;
  isMe: boolean;
}

export function LobbyView({
  game,
  players,
}: {
  game: {
    id: string;
    name: string;
    joinCode: string;
    status: string;
    maxPlayers: number;
    openHoldings: boolean;
    isHost: boolean;
  };
  players: LobbyPlayer[];
}) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // Poll so joining players appear without a manual refresh.
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [router]);

  const start = () =>
    startTransition(async () => {
      const result = await startGameAction(game.id);
      if (!result.ok) {
        toast.error(t(result.messageKey));
        return;
      }
      toast.success(t("lobby.startedToast"));
      router.push("/game");
    });

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(game.joinCode);
      toast.success(t("lobby.codeCopied"));
    } catch {
      toast.error(t("lobby.codeCopyFailed"));
    }
  };

  const seatsLeft = game.maxPlayers - players.length;

  return (
    <PageShell>
      <PageHeader
        kicker={t("lobby.kicker")}
        title={game.name}
        description={t("lobby.description")}
        actions={
          <Button variant="outline" disabled={pending} onClick={() => router.refresh()}>
            <RotateCcw className="size-3.5" />
            {t("game.turn.refresh")}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Users className="size-5" />
              {t("lobby.seats", { filled: players.length, total: game.maxPlayers })}
            </CardTitle>
            <CardDescription>
              {seatsLeft > 0
                ? t("lobby.waitingForPlayers", { count: seatsLeft })
                : t("lobby.tableFull")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {players.map((player) => (
              <div
                key={player.id}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-3",
                  player.isMe && "border-primary/60 bg-primary/5",
                )}
              >
                <span
                  className="flex size-9 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: player.accent }}
                >
                  {player.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    {player.name}
                    {player.isBanker ? (
                      <Badge variant="secondary" className="gap-1 text-[10px]">
                        <Landmark className="size-2.5" />
                        {t("common.labels.banker")}
                      </Badge>
                    ) : null}
                    {player.isMe ? (
                      <Badge className="text-[10px]">{t("lobby.you")}</Badge>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("lobby.seatNumber", { seat: player.seat + 1 })}
                  </p>
                </div>
              </div>
            ))}

            {Array.from({ length: Math.max(0, seatsLeft) }, (_, i) => (
              <div
                key={`empty-${i}`}
                className="flex items-center gap-3 rounded-lg border border-dashed p-3 text-sm text-muted-foreground"
              >
                <span className="flex size-9 items-center justify-center rounded-full border border-dashed text-xs">
                  {players.length + i + 1}
                </span>
                {t("lobby.emptySeat")}
              </div>
            ))}

            {game.isHost ? (
              <Button
                size="lg"
                className="mt-3 w-full"
                disabled={players.length < 2 || pending}
                onClick={start}
              >
                <Play className="size-4" />
                {t("lobby.start")}
              </Button>
            ) : (
              <p className="mt-3 rounded-md bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                {t("lobby.waitingForHost")}
              </p>
            )}
          </CardContent>
        </Card>

        <aside className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("lobby.inviteTitle")}</CardTitle>
              <CardDescription>{t("lobby.inviteBody")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="rounded-lg border border-dashed py-4 text-center font-display text-4xl tracking-[0.2em]">
                {game.joinCode}
              </p>
              <Button variant="outline" className="w-full" onClick={copyCode}>
                <Copy className="size-3.5" />
                {t("lobby.copyCode")}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("lobby.houseRules")}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {game.openHoldings
                ? t("setup.house.open.title")
                : t("setup.house.secret.title")}
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
