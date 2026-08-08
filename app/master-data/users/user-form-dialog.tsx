"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, KeyRound, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  generatePassword,
  type MasterCorporation,
  type MasterRole,
  type MasterUser,
} from "@/lib/master-data";
import { cn } from "@/lib/utils";
import {
  PASSWORD_MODES,
  userFormSchema,
  type UserFormValues,
} from "@/lib/validation/master-data";

/** Sentinel for "no corporation" — Base UI's Select cannot hold an empty value. */
const NO_CORP = "__none__";

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  roles,
  corporations,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null when adding. */
  user: MasterUser | null;
  roles: MasterRole[];
  corporations: MasterCorporation[];
  onSubmit: (values: UserFormValues) => void;
}) {
  const t = useT();
  const isEdit = user !== null;
  const [generated, setGenerated] = useState("");

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      username: "",
      roleId: "",
      corporationId: "",
      status: "active",
      passwordMode: "generate",
      password: "",
      isEdit: false,
    },
  });

  // Reload the form whenever the dialog opens on a different row.
  useEffect(() => {
    if (!open) return;
    form.reset({
      fullName: user?.fullName ?? "",
      email: user?.email ?? "",
      username: user?.username ?? "",
      roleId: user?.roleId ?? "",
      corporationId: user?.corporationId ?? "",
      status: user?.status ?? "active",
      passwordMode: "generate",
      password: "",
      isEdit: user !== null,
    });
    setGenerated("");
  }, [open, user, form]);

  const passwordMode = form.watch("passwordMode");
  const status = form.watch("status");

  const fieldError = (name: keyof UserFormValues) => {
    const message = form.formState.errors[name]?.message;
    return message ? <p className="text-xs text-destructive">{t(String(message))}</p> : null;
  };

  const regenerate = () => {
    const next = generatePassword();
    setGenerated(next);
    form.setValue("password", next);
  };

  const copyGenerated = async () => {
    try {
      await navigator.clipboard.writeText(generated);
      toast.success(t("masterData.users.form.passwordCopied"));
    } catch {
      toast.error(t("masterData.users.form.passwordCopyFailed"));
    }
  };

  const submit = form.handleSubmit((values) => {
    onSubmit(values);
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? t("masterData.users.form.editTitle")
              : t("masterData.users.form.addTitle")}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? t("masterData.users.form.editDescription")
              : t("masterData.users.form.addDescription")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="md-fullName">
              {t("masterData.users.fields.fullName")} <Required />
            </Label>
            <Input
              id="md-fullName"
              placeholder={t("masterData.users.form.fullNamePlaceholder")}
              aria-invalid={Boolean(form.formState.errors.fullName)}
              {...form.register("fullName")}
            />
            {fieldError("fullName")}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="md-email">
                {t("masterData.users.fields.email")} <Required />
              </Label>
              <Input
                id="md-email"
                type="email"
                placeholder={t("masterData.users.form.emailPlaceholder")}
                aria-invalid={Boolean(form.formState.errors.email)}
                {...form.register("email")}
              />
              {fieldError("email")}
            </div>

            <div className="space-y-2">
              <Label htmlFor="md-username">
                {t("masterData.users.fields.username")} <Required />
              </Label>
              <Input
                id="md-username"
                placeholder={t("masterData.users.form.usernamePlaceholder")}
                aria-invalid={Boolean(form.formState.errors.username)}
                {...form.register("username")}
              />
              {fieldError("username")}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>
                {t("masterData.users.fields.role")} <Required />
              </Label>
              <Select
                value={form.watch("roleId") || null}
                onValueChange={(value) =>
                  form.setValue("roleId", String(value ?? ""), { shouldValidate: true })
                }
              >
                <SelectTrigger
                  className="w-full"
                  aria-invalid={Boolean(form.formState.errors.roleId)}
                >
                  <SelectValue>
                    {(value) =>
                      roles.find((role) => role.id === value)?.name ??
                      t("masterData.users.form.rolePlaceholder")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldError("roleId")}
            </div>

            <div className="space-y-2">
              <Label>{t("masterData.users.fields.corporation")}</Label>
              <Select
                value={form.watch("corporationId") || NO_CORP}
                onValueChange={(value) =>
                  form.setValue("corporationId", value === NO_CORP ? "" : String(value))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {(value) =>
                      corporations.find((corp) => corp.id === value)?.name ??
                      t("masterData.users.form.noCorporation")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CORP}>
                    {t("masterData.users.form.noCorporation")}
                  </SelectItem>
                  {corporations.map((corp) => (
                    <SelectItem key={corp.id} value={corp.id}>
                      {corp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {t("masterData.users.form.corporationHint")}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="md-status" className="cursor-pointer">
                {t("masterData.users.fields.status")}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t("masterData.users.form.statusHint")}
              </p>
            </div>
            <Switch
              id="md-status"
              checked={status === "active"}
              onCheckedChange={(checked) =>
                form.setValue("status", checked ? "active" : "inactive")
              }
            />
          </div>

          {/* Password options only exist while creating an account. */}
          {!isEdit ? (
            <div className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <KeyRound className="size-4 text-muted-foreground" />
                <Label>{t("masterData.users.form.passwordTitle")}</Label>
              </div>

              <div className="grid gap-2">
                {PASSWORD_MODES.map((mode) => (
                  <label
                    key={mode}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors",
                      passwordMode === mode && "border-primary/60 bg-primary/5",
                    )}
                  >
                    <input
                      type="radio"
                      value={mode}
                      checked={passwordMode === mode}
                      onChange={() => {
                        form.setValue("passwordMode", mode);
                        form.setValue("password", "");
                        setGenerated("");
                      }}
                      className="mt-0.5 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">
                        {t(`masterData.users.form.passwordModes.${mode}.title`)}
                      </span>
                      <span className="block text-xs leading-relaxed text-muted-foreground">
                        {t(`masterData.users.form.passwordModes.${mode}.body`)}
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              {passwordMode === "manual" ? (
                <div className="space-y-2">
                  <Label htmlFor="md-password">
                    {t("masterData.users.form.passwordLabel")} <Required />
                  </Label>
                  <Input
                    id="md-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={t("masterData.users.form.passwordPlaceholder")}
                    aria-invalid={Boolean(form.formState.errors.password)}
                    {...form.register("password")}
                  />
                  {fieldError("password")}
                </div>
              ) : null}

              {passwordMode === "generate" ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={regenerate}>
                      <RefreshCw className="size-3.5" />
                      {generated
                        ? t("masterData.users.form.regenerate")
                        : t("masterData.users.form.generate")}
                    </Button>
                    {generated ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={copyGenerated}
                      >
                        <Copy className="size-3.5" />
                        {t("masterData.users.form.copy")}
                      </Button>
                    ) : null}
                  </div>
                  {generated ? (
                    <p className="rounded-md bg-muted px-3 py-2 font-mono text-sm break-all">
                      {generated}
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {t("masterData.users.form.generateHint")}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button type="submit">
              {isEdit
                ? t("masterData.actions.saveChanges")
                : t("masterData.users.form.submitAdd")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Required() {
  return (
    <span className="text-destructive" aria-hidden>
      *
    </span>
  );
}
