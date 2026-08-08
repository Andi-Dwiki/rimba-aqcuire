"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, Info, Save, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { MenuPreview } from "@/app/master-data/roles/menu-preview";
import { PermissionMatrix } from "@/app/master-data/roles/permission-matrix";
import { useMasterData } from "@/app/master-data/store";
import { useT } from "@/components/language-provider";
import { MasterDataBreadcrumb } from "@/components/master-data/master-data-breadcrumb";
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
import { countActiveUsersByRole, countUsersByRole, type MasterRole } from "@/lib/master-data";
import { roleFormSchema, type RoleFormValues } from "@/lib/validation/master-data";

export function RoleEditor({ role }: { role: MasterRole | null }) {
  const t = useT();
  const router = useRouter();
  const { users, createRole, updateRole } = useMasterData();
  const isEdit = role !== null;

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    mode: "onTouched",
    defaultValues: {
      name: role?.name ?? "",
      description: role?.description ?? "",
      permissions: role ? structuredClone(role.permissions) : {},
    },
  });

  const permissions = form.watch("permissions");
  const assigned = role ? countUsersByRole(users, role.id) : 0;
  const activeAssigned = role ? countActiveUsersByRole(users, role.id) : 0;

  const fieldError = (name: "name" | "description") => {
    const message = form.formState.errors[name]?.message;
    return message ? <p className="text-xs text-destructive">{t(String(message))}</p> : null;
  };

  const submit = form.handleSubmit((values) => {
    if (isEdit && role) {
      updateRole(role.id, values);
      toast.success(t("masterData.roles.toast.updated", { name: values.name }));
    } else {
      createRole(values);
      toast.success(t("masterData.roles.toast.created", { name: values.name }));
    }
    router.push("/master-data/roles");
  });

  return (
    <PageShell width="wide">
      <MasterDataBreadcrumb
        trail={[
          { label: t("masterData.roles.title"), href: "/master-data/roles" },
          {
            label: isEdit
              ? t("masterData.roles.form.editTitle")
              : t("masterData.roles.form.addTitle"),
          },
        ]}
      />

      <PageHeader
        kicker={t("masterData.kicker")}
        title={
          isEdit
            ? t("masterData.roles.form.editHeading", { name: role.name })
            : t("masterData.roles.form.addTitle")
        }
        description={t("masterData.roles.form.description")}
        actions={
          <>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/master-data/roles" />}
            >
              <ArrowLeft className="size-4" />
              {t("common.actions.back")}
            </Button>
            <Button onClick={submit}>
              <Save className="size-4" />
              {isEdit
                ? t("masterData.actions.saveChanges")
                : t("masterData.roles.form.submitAdd")}
            </Button>
          </>
        }
      />

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  {t("masterData.roles.form.detailsTitle")}
                </CardTitle>
                <CardDescription>
                  {t("masterData.roles.form.detailsDescription")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="role-name">
                    {t("masterData.roles.fields.name")}{" "}
                    <span className="text-destructive" aria-hidden>
                      *
                    </span>
                  </Label>
                  <Input
                    id="role-name"
                    placeholder={t("masterData.roles.form.namePlaceholder")}
                    aria-invalid={Boolean(form.formState.errors.name)}
                    {...form.register("name")}
                  />
                  {fieldError("name")}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role-description">
                    {t("masterData.roles.fields.description")}
                  </Label>
                  <textarea
                    id="role-description"
                    rows={3}
                    placeholder={t("masterData.roles.form.descriptionPlaceholder")}
                    aria-invalid={Boolean(form.formState.errors.description)}
                    className="flex w-full rounded-lg border bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                    {...form.register("description")}
                  />
                  {fieldError("description")}
                </div>

                {role?.isSystem ? (
                  <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                    <Info className="mt-px size-3.5 shrink-0" />
                    {t("masterData.roles.form.systemNote")}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-display text-2xl">
                  <ShieldCheck className="size-5" />
                  {t("masterData.roles.matrix.title")}
                </CardTitle>
                <CardDescription>
                  {t("masterData.roles.matrix.description")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PermissionMatrix
                  value={permissions}
                  onChange={(next) =>
                    form.setValue("permissions", next, { shouldDirty: true })
                  }
                />
              </CardContent>
            </Card>
          </div>

          <aside className="min-w-0 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Eye className="size-4" />
                  {t("masterData.roles.preview.title")}
                </CardTitle>
                <CardDescription>
                  {t("masterData.roles.preview.description")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MenuPreview permissions={permissions} />
              </CardContent>
            </Card>

            {isEdit ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    {t("masterData.roles.usage.title")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {t("masterData.roles.usage.total")}
                    </span>
                    <Badge variant="outline">{assigned}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {t("masterData.roles.usage.active")}
                    </span>
                    <Badge variant="outline">{activeAssigned}</Badge>
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </aside>
        </div>
      </form>
    </PageShell>
  );
}
