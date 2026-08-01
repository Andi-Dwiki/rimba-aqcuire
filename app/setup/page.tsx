"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Eye,
  EyeOff,
  Info,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { createGameAction } from "@/app/setup/actions";
import { Money } from "@/components/corp-chip";
import { useLanguage } from "@/components/language-provider";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { HAND_SIZE, STARTING_MONEY } from "@/lib/corporations";
import { STARTING_BILLS } from "@/lib/reference";
import { cn } from "@/lib/utils";
import { createGameFormSchema } from "@/lib/validation/game";

type CreateValues = z.infer<typeof createGameFormSchema>;

const STEPS = [
  { n: 1, key: "players" },
  { n: 2, key: "house" },
  { n: 3, key: "deal" },
];

interface StepContent {
  title: string;
  body: string;
}

export default function SetupPage() {
  const { t, tRaw } = useLanguage();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const firstTimeSteps = tRaw<StepContent[]>("setup.firstTimeSteps");
  const setupSteps = tRaw<StepContent[]>("setup.setupSteps");

  const [step, setStep] = useState(1);
  const [firstTimeDone, setFirstTimeDone] = useState<number[]>([]);

  // The same Zod schema the server validates with.
  const form = useForm<CreateValues>({
    resolver: zodResolver(createGameFormSchema),
    defaultValues: { name: "", playerName: "", maxPlayers: 4, openHoldings: true },
    mode: "onChange",
  });
  const tableName = form.watch("name");
  const maxPlayers = form.watch("maxPlayers");
  const openHoldings = form.watch("openHoldings");
  const nameInvalid = !createGameFormSchema.shape.name.safeParse(tableName).success;

  const create = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await createGameAction({
        ...values,
        playerName: values.playerName?.trim() || undefined,
      });
      if (!result.ok) {
        toast.error(t(result.messageKey));
        return;
      }
      toast.success(t("setup.deal.createdToast", { code: result.data.joinCode }));
      router.push(`/setup/lobby/${result.data.id}`);
    }),
  );

  return (
    <PageShell>
      <PageHeader
        kicker={t("setup.kicker")}
        title={t("setup.title")}
        description={t("setup.descriptionLive")}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/games" />}>
            {t("games.title")}
          </Button>
        }
      />

      <ol className="mb-8 grid gap-2 sm:grid-cols-3">
        {STEPS.map((s) => {
          const done = s.n < step;
          const active = s.n === step;
          return (
            <li key={s.n}>
              <button
                type="button"
                onClick={() => setStep(s.n)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                  active && "border-primary/60 bg-primary/5",
                  !active && !done && "border-dashed",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    active && "bg-primary text-primary-foreground",
                    done && "bg-foreground/80 text-background",
                    !active && !done && "bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3.5" /> : s.n}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {t(`setup.steps.${s.key}.title`)}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {t(`setup.steps.${s.key}.hint`)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          {step === 1 ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  {t("setup.players.title")}
                </CardTitle>
                <CardDescription>{t("setup.players.descriptionLive")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="table-name">{t("setup.players.tableName")}</Label>
                  <Input
                    id="table-name"
                    placeholder={t("setup.players.tableNamePlaceholder")}
                    {...form.register("name")}
                  />
                  {tableName.length > 0 && nameInvalid ? (
                    <p className="text-xs text-destructive">
                      {t("setup.players.tableNameRequired")}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="seat-name">{t("setup.players.yourName")}</Label>
                  <Input
                    id="seat-name"
                    placeholder={t("setup.players.yourNamePlaceholder")}
                    {...form.register("playerName")}
                  />
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>{t("setup.players.countLabel")}</Label>
                  <div className="flex flex-wrap gap-2">
                    {[2, 3, 4, 5, 6].map((n) => (
                      <Button
                        key={n}
                        variant={maxPlayers === n ? "default" : "outline"}
                        onClick={() => form.setValue("maxPlayers", n)}
                        className="w-12"
                      >
                        {n}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("setup.players.seatsHint", { count: maxPlayers })}
                  </p>
                </div>

                {maxPlayers === 2 ? (
                  <div className="flex items-start gap-2.5 rounded-lg border border-primary/40 bg-primary/5 p-3">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                    <p className="text-xs leading-relaxed">
                      <span className="font-semibold">
                        {t("setup.players.twoPlayerTitle")}
                      </span>{" "}
                      {t("setup.players.twoPlayerBody")}{" "}
                      <Link
                        href="/rules/two-player"
                        className="font-semibold text-primary underline underline-offset-2"
                      >
                        {t("setup.players.twoPlayerLink")}
                      </Link>
                      .
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {step === 2 ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-2xl">
                    {t("setup.house.title")}
                  </CardTitle>
                  <CardDescription>{t("setup.house.description")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => form.setValue("openHoldings", true)}
                      className={cn(
                        "space-y-2 rounded-lg border p-4 text-left transition-all hover:border-primary/60",
                        openHoldings && "border-primary ring-1 ring-primary",
                      )}
                    >
                      <Eye className="size-5 text-primary" />
                      <p className="text-sm font-semibold">
                        {t("setup.house.open.title")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("setup.house.open.body")}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => form.setValue("openHoldings", false)}
                      className={cn(
                        "space-y-2 rounded-lg border p-4 text-left transition-all hover:border-primary/60",
                        !openHoldings && "border-primary ring-1 ring-primary",
                      )}
                    >
                      <EyeOff className="size-5" />
                      <p className="text-sm font-semibold">
                        {t("setup.house.secret.title")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("setup.house.secret.body")}
                      </p>
                    </button>
                  </div>
                  <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                    <Info className="mt-px size-3.5 shrink-0" />
                    {t("setup.house.trayNote")}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-xl">
                    {t("setup.house.firstTimeTitle")}
                  </CardTitle>
                  <CardDescription>
                    {t("setup.house.firstTimeDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {firstTimeSteps.map((s, i) => {
                    const checked = firstTimeDone.includes(i);
                    return (
                      <label
                        key={s.title}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                          checked && "border-primary/40 bg-primary/5",
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(value) =>
                            setFirstTimeDone((prev) =>
                              value ? [...prev, i] : prev.filter((x) => x !== i),
                            )
                          }
                          className="mt-0.5"
                        />
                        <span>
                          <span
                            className={cn(
                              "block text-sm font-semibold",
                              checked && "line-through decoration-muted-foreground",
                            )}
                          >
                            {s.title}
                          </span>
                          <span className="block text-xs leading-relaxed text-muted-foreground">
                            {s.body}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </CardContent>
              </Card>
            </>
          ) : null}

          {step === 3 ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  {t("setup.deal.title")}
                </CardTitle>
                <CardDescription>
                  {t("setup.deal.descriptionLive", { count: HAND_SIZE })}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <dl className="grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {t("setup.players.tableName")}
                    </dt>
                    <dd className="font-semibold">
                      {tableName?.trim() || t("setup.deal.unnamed")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {t("setup.deal.summaryPlayers")}
                    </dt>
                    <dd className="font-semibold tabular">{maxPlayers}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {t("setup.deal.summaryHoldings")}
                    </dt>
                    <dd className="font-semibold">
                      {openHoldings
                        ? t("setup.deal.holdingsOpen")
                        : t("setup.deal.holdingsSecret")}
                    </dd>
                  </div>
                </dl>

                <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                  <Info className="mt-px size-3.5 shrink-0" />
                  {t("setup.deal.lobbyNote")}
                </p>

                <Button
                  size="lg"
                  className="w-full"
                  disabled={nameInvalid || pending}
                  onClick={create}
                >
                  {t("setup.deal.create")}
                  <ArrowRight className="size-4" />
                </Button>
              </CardContent>
            </Card>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="size-4" />
              {t("common.actions.back")}
            </Button>
            <Button
              disabled={step === 3 || (step === 1 && nameInvalid)}
              onClick={() => setStep((s) => Math.min(3, s + 1))}
            >
              {t("common.actions.continue")}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>

        <aside className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Banknote className="size-4" />
                {t("setup.aside.moneyTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {STARTING_BILLS.map((bill) => (
                <div
                  key={bill.denomination}
                  className="flex items-center justify-between rounded-md border border-dashed px-3 py-2 text-sm"
                >
                  <span className="text-muted-foreground">
                    {t("setup.aside.billLine", {
                      count: bill.count,
                      denomination: `$${bill.denomination.toLocaleString("en-US")}`,
                    })}
                  </span>
                  <Money
                    amount={bill.count * bill.denomination}
                    className="font-semibold"
                  />
                </div>
              ))}
              <Separator />
              <div className="flex items-center justify-between px-3 text-sm font-semibold">
                <span>{t("setup.aside.perPlayer")}</span>
                <Money amount={STARTING_MONEY} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="size-4" />
                {t("setup.aside.checklistTitle")}
              </CardTitle>
              <CardDescription>
                {t("setup.aside.checklistDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {setupSteps.map((s, i) => (
                  <li key={s.title} className="flex gap-2.5">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground tabular">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-xs font-semibold">{s.title}</span>
                      <span className="block text-xs leading-relaxed text-muted-foreground">
                        {s.body}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
