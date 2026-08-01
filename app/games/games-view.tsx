"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LayoutGrid, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { abandonGameAction, joinGameAction } from "@/app/setup/actions";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinGameSchema } from "@/lib/validation/game";

type JoinValues = z.infer<typeof joinGameSchema>;

interface GameRow {
  id: string;
  name: string;
  joinCode: string;
  status: "LOBBY" | "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  round: number;
  maxPlayers: number;
  isHost: boolean;
  players: { id: string; name: string; initials: string; accent: string }[];
}

export function GamesView({ games }: { games: GameRow[] }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // Same Zod schema the server validates with, so the form and the API agree.
  const form = useForm<JoinValues>({
    resolver: zodResolver(joinGameSchema),
    defaultValues: { joinCode: "" },
    mode: "onSubmit",
  });

  const join = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await joinGameAction(values);
      if (!result.ok) {
        toast.error(t(result.messageKey));
        return;
      }
      toast.success(t("games.joinedToast"));
      router.push(`/setup/lobby/${result.data.id}`);
    }),
  );

  const abandon = (gameId: string) => {
    if (!window.confirm(t("games.abandonConfirm"))) return;
    startTransition(async () => {
      const result = await abandonGameAction(gameId);
      if (!result.ok) {
        toast.error(t(result.messageKey));
        return;
      }
      toast.success(t("games.abandonedToast"));
      router.refresh();
    });
  };

  return (
    <PageShell>
      <PageHeader
        kicker={t("games.kicker")}
        title={t("games.title")}
        description={t("games.description")}
        actions={
          <Button nativeButton={false} render={<Link href="/setup" />}>
            <Plus className="size-3.5" />
            {t("common.actions.newGame")}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-3">
          {games.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-muted">
                  <LayoutGrid className="size-5 text-muted-foreground" />
                </span>
                <p className="font-display text-xl">{t("games.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {t("games.emptyBody")}
                </p>
                <Button nativeButton={false} render={<Link href="/setup" />}>
                  {t("common.actions.setUpGame")}
                </Button>
              </CardContent>
            </Card>
          ) : (
            games.map((game) => (
              <Card key={game.id}>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xl">{game.name}</p>
                      <Badge
                        variant={game.status === "IN_PROGRESS" ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {t(`games.status.${game.status}`)}
                      </Badge>
                      {game.isHost ? (
                        <Badge variant="outline" className="text-[10px]">
                          {t("games.host")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t(game.status === "LOBBY" ? "games.metaLobby" : "games.meta", {
                        code: game.joinCode,
                        players: game.players.length,
                        seats: game.maxPlayers,
                        round: game.round,
                      })}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {game.players.map((player) => (
                        <span
                          key={player.id}
                          title={player.name}
                          className="flex size-6 items-center justify-center rounded-full text-[9px] font-bold text-white"
                          style={{ backgroundColor: player.accent }}
                        >
                          {player.initials}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                  {game.isHost && game.status !== "COMPLETED" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("games.abandon")}
                      title={t("games.abandon")}
                      disabled={pending}
                      onClick={() => abandon(game.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link
                        href={
                          game.status === "LOBBY"
                            ? `/setup/lobby/${game.id}`
                            : `/game?g=${game.id}`
                        }
                      />
                    }
                  >
                    {game.status === "LOBBY" ? t("games.openLobby") : t("games.openTable")}
                    <ArrowRight className="size-3.5" />
                  </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <aside className="min-w-0">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="size-4" />
                {t("games.joinTitle")}
              </CardTitle>
              <CardDescription>{t("games.joinBody")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={join} className="space-y-3" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="join-code">{t("games.joinCodeLabel")}</Label>
                  <Input
                    id="join-code"
                    maxLength={6}
                    placeholder="SAXON1"
                    className="font-display text-lg tracking-[0.2em] uppercase"
                    {...form.register("joinCode")}
                  />
                  {form.formState.errors.joinCode ? (
                    <p className="text-xs text-destructive">
                      {t("errors.invalidCode")}
                    </p>
                  ) : null}
                </div>
                <Button type="submit" className="w-full" disabled={pending}>
                  {t("games.join")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
