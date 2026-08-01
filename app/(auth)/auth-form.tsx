"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { loginAction, registerAction } from "@/app/(auth)/actions";
import { BrandMark } from "@/components/brand-mark";
import { useT } from "@/components/language-provider";
import { PageShell } from "@/components/page-shell";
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
import { credentialsSchema, registerSchema } from "@/lib/validation/auth";

type RegisterValues = z.infer<typeof registerSchema>;

/**
 * One form component serves both modes. Register is a superset of login, so the
 * form is typed as the register shape with the login fields required — that way
 * the resolver needs no cast and field names stay compile-checked.
 */
type FormValues = RegisterValues;

export function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next: string;
}) {
  const t = useT();
  const router = useRouter();
  const isLogin = mode === "login";

  // Login only validates the two credential fields, but carries the other two
  // (unused, always "") so the resolver's shape matches the register shape.
  // One useForm then serves both modes with no cast and checked field names.
  const loginAsFormShape = credentialsSchema.extend({
    name: z.string(),
    confirmPassword: z.string(),
  });
  const form = useForm<FormValues>({
    resolver: zodResolver(isLogin ? loginAsFormShape : registerSchema),
    defaultValues: { email: "", password: "", name: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = isLogin
      ? await loginAction({ email: values.email, password: values.password })
      : await registerAction(values);

    if (!result.ok) {
      toast.error(t(result.messageKey));
      return;
    }
    toast.success(t(isLogin ? "auth.loggedIn" : "auth.registered"));
    router.push(next);
    router.refresh();
  });

  const fieldError = (field: keyof FormValues) =>
    form.formState.errors[field]?.message ? (
      <p className="text-xs text-destructive">
        {t(`auth.fieldErrors.${String(field)}`)}
      </p>
    ) : null;

  return (
    <PageShell width="narrow">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <BrandMark className="size-9" />
          <h1 className="font-display text-3xl">
            {t(isLogin ? "auth.loginTitle" : "auth.registerTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(isLogin ? "auth.loginSubtitle" : "auth.registerSubtitle")}
          </p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              {t(isLogin ? "auth.loginCard" : "auth.registerCard")}
            </CardTitle>
            <CardDescription>{t("auth.credentialsOnly")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              {!isLogin ? (
                <div className="space-y-2">
                  <Label htmlFor="name">{t("auth.name")}</Label>
                  <Input id="name" autoComplete="name" {...form.register("name")} />
                  {fieldError("name")}
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="email">{t("auth.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...form.register("email")}
                />
                {fieldError("email")}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  {...form.register("password")}
                />
                {fieldError("password")}
              </div>

              {!isLogin ? (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">{t("auth.confirmPassword")}</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    {...form.register("confirmPassword")}
                  />
                  {fieldError("confirmPassword")}
                </div>
              ) : null}

              <Button
                type="submit"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                {isLogin ? (
                  <LogIn className="size-4" />
                ) : (
                  <UserPlus className="size-4" />
                )}
                {t(isLogin ? "auth.login" : "auth.register")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t(isLogin ? "auth.noAccount" : "auth.haveAccount")}{" "}
          <Link
            href={isLogin ? "/register" : "/login"}
            className="font-semibold text-primary underline underline-offset-2"
          >
            {t(isLogin ? "auth.register" : "auth.login")}
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
