"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef } from "react";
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
import { Switch } from "@/components/ui/switch";
import type { MasterCorporation } from "@/lib/master-data";
import {
  corporationFormSchema,
  type CorporationFormValues,
} from "@/lib/validation/master-data";

/** Anything larger is refused by the picker — see the note in the upload hint. */
const MAX_LOGO_BYTES = 512 * 1024;

export function CorporationFormDialog({
  open,
  onOpenChange,
  corporation,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  corporation: MasterCorporation | null;
  onSubmit: (values: CorporationFormValues) => void;
}) {
  const t = useT();
  const isEdit = corporation !== null;
  const fileInput = useRef<HTMLInputElement>(null);

  const form = useForm<CorporationFormValues>({
    resolver: zodResolver(corporationFormSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      code: "",
      address: "",
      city: "",
      picName: "",
      picPhone: "",
      picEmail: "",
      status: "active",
      notes: "",
      logoUrl: null,
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: corporation?.name ?? "",
      code: corporation?.code ?? "",
      address: corporation?.address ?? "",
      city: corporation?.city ?? "",
      picName: corporation?.picName ?? "",
      picPhone: corporation?.picPhone ?? "",
      picEmail: corporation?.picEmail ?? "",
      status: corporation?.status ?? "active",
      notes: corporation?.notes ?? "",
      logoUrl: corporation?.logoUrl ?? null,
    });
  }, [open, corporation, form]);

  const status = form.watch("status");
  const logoUrl = form.watch("logoUrl");

  const fieldError = (name: keyof CorporationFormValues) => {
    const message = form.formState.errors[name]?.message;
    return message ? <p className="text-xs text-destructive">{t(String(message))}</p> : null;
  };

  /**
   * Simulated upload: the file never leaves the browser. It is read into a
   * data URI purely so the preview looks real; a backend would replace this
   * with a signed upload and store the returned URL instead.
   */
  const pickLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("masterData.corporations.form.logoTypeError"));
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error(t("masterData.corporations.form.logoSizeError"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      form.setValue("logoUrl", String(reader.result), { shouldDirty: true });
      toast.success(t("masterData.corporations.form.logoAttached"));
    };
    reader.readAsDataURL(file);
  };

  const submit = form.handleSubmit((values) => {
    onSubmit(values);
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? t("masterData.corporations.form.editTitle")
              : t("masterData.corporations.form.addTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("masterData.corporations.form.description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="corp-name">
                  {t("masterData.corporations.fields.name")} <Required />
                </Label>
                <Input
                  id="corp-name"
                  placeholder={t("masterData.corporations.form.namePlaceholder")}
                  aria-invalid={Boolean(form.formState.errors.name)}
                  {...form.register("name")}
                />
                {fieldError("name")}
              </div>

              <div className="space-y-2">
                <Label htmlFor="corp-code">
                  {t("masterData.corporations.fields.code")} <Required />
                </Label>
                <Input
                  id="corp-code"
                  placeholder="WEAVE"
                  className="font-mono uppercase"
                  aria-invalid={Boolean(form.formState.errors.code)}
                  {...form.register("code")}
                />
                {fieldError("code") ?? (
                  <p className="text-xs text-muted-foreground">
                    {t("masterData.corporations.form.codeHint")}
                  </p>
                )}
              </div>
            </div>

            {/* Logo picker — UI simulation only, nothing is uploaded. */}
            <div className="space-y-2">
              <Label>{t("masterData.corporations.fields.logo")}</Label>
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-3">
                {logoUrl ? (
                  <Image
                    src={logoUrl}
                    alt=""
                    width={72}
                    height={72}
                    unoptimized
                    className="size-[72px] rounded-md object-cover"
                  />
                ) : (
                  <span className="flex size-[72px] items-center justify-center rounded-md bg-muted">
                    <ImagePlus className="size-6 text-muted-foreground" />
                  </span>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    pickLogo(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInput.current?.click()}
                >
                  <Upload className="size-3.5" />
                  {t("masterData.corporations.form.chooseLogo")}
                </Button>
                {logoUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => form.setValue("logoUrl", null, { shouldDirty: true })}
                  >
                    <Trash2 className="size-3" />
                    {t("masterData.corporations.form.removeLogo")}
                  </Button>
                ) : null}
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {t("masterData.corporations.form.logoHint")}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="corp-address">
              {t("masterData.corporations.fields.address")} <Required />
            </Label>
            <Input
              id="corp-address"
              placeholder={t("masterData.corporations.form.addressPlaceholder")}
              aria-invalid={Boolean(form.formState.errors.address)}
              {...form.register("address")}
            />
            {fieldError("address")}
          </div>

          <div className="space-y-2">
            <Label htmlFor="corp-city">
              {t("masterData.corporations.fields.city")} <Required />
            </Label>
            <Input
              id="corp-city"
              placeholder={t("masterData.corporations.form.cityPlaceholder")}
              aria-invalid={Boolean(form.formState.errors.city)}
              {...form.register("city")}
            />
            {fieldError("city")}
          </div>

          <div className="rounded-lg border p-3">
            <p className="mb-3 text-sm font-medium">
              {t("masterData.corporations.form.picTitle")}
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="corp-pic-name">
                  {t("masterData.corporations.fields.picName")} <Required />
                </Label>
                <Input
                  id="corp-pic-name"
                  aria-invalid={Boolean(form.formState.errors.picName)}
                  {...form.register("picName")}
                />
                {fieldError("picName")}
              </div>
              <div className="space-y-2">
                <Label htmlFor="corp-pic-phone">
                  {t("masterData.corporations.fields.picPhone")} <Required />
                </Label>
                <Input
                  id="corp-pic-phone"
                  inputMode="tel"
                  placeholder={t("masterData.corporations.form.picPhonePlaceholder")}
                  aria-invalid={Boolean(form.formState.errors.picPhone)}
                  {...form.register("picPhone")}
                />
                {fieldError("picPhone")}
              </div>
              <div className="space-y-2">
                <Label htmlFor="corp-pic-email">
                  {t("masterData.corporations.fields.picEmail")} <Required />
                </Label>
                <Input
                  id="corp-pic-email"
                  type="email"
                  placeholder={t("masterData.corporations.form.picEmailPlaceholder")}
                  aria-invalid={Boolean(form.formState.errors.picEmail)}
                  {...form.register("picEmail")}
                />
                {fieldError("picEmail")}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="corp-notes">
              {t("masterData.corporations.fields.notes")}
            </Label>
            <textarea
              id="corp-notes"
              rows={2}
              placeholder={t("masterData.corporations.form.notesPlaceholder")}
              aria-invalid={Boolean(form.formState.errors.notes)}
              className="flex w-full rounded-lg border bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
              {...form.register("notes")}
            />
            {fieldError("notes")}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="corp-status" className="cursor-pointer">
                {t("masterData.corporations.fields.status")}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t("masterData.corporations.form.statusHint")}
              </p>
            </div>
            <Switch
              id="corp-status"
              checked={status === "active"}
              onCheckedChange={(checked) =>
                form.setValue("status", checked ? "active" : "inactive")
              }
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button type="submit">
              {isEdit
                ? t("masterData.actions.saveChanges")
                : t("masterData.corporations.form.submitAdd")}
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
