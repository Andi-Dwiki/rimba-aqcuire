"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Copy, Pencil, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useMasterData } from "@/app/master-data/store";
import { useT } from "@/components/language-provider";
import { DataTable, SortableHeader } from "@/components/master-data/data-table";
import { MasterDataBreadcrumb } from "@/components/master-data/master-data-breadcrumb";
import {
  ConfirmDialog,
  EmptyState,
  RowActions,
} from "@/components/master-data/primitives";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  countActiveUsersByRole,
  countGrantedActions,
  countUsersByRole,
  type MasterRole,
} from "@/lib/master-data";

export function RolesView() {
  const t = useT();
  const { roles, users, duplicateRole, deleteRole } = useMasterData();

  const [search, setSearch] = useState("");
  const [previewEmpty, setPreviewEmpty] = useState(false);
  const [confirm, setConfirm] = useState<MasterRole | null>(null);

  const data = previewEmpty ? [] : roles;

  const columns = useMemo<ColumnDef<MasterRole, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.roles.fields.name")} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.original.name}</span>
            {row.original.isSystem ? (
              <Badge variant="secondary" className="text-[10px]">
                {t("masterData.roles.system")}
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "description",
        header: () => t("masterData.roles.fields.description"),
        cell: ({ row }) => (
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            {row.original.description || "—"}
          </p>
        ),
      },
      {
        id: "userCount",
        accessorFn: (row) => countUsersByRole(users, row.id),
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.roles.fields.userCount")} />
        ),
        cell: ({ row }) => {
          const total = countUsersByRole(users, row.original.id);
          const active = countActiveUsersByRole(users, row.original.id);
          return (
            <div className="text-sm tabular">
              <span className="font-medium">{total}</span>
              <span className="ml-1 text-xs text-muted-foreground">
                {t("masterData.roles.activeOf", { count: active })}
              </span>
            </div>
          );
        },
      },
      {
        id: "grants",
        accessorFn: (row) => countGrantedActions(row.permissions),
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.roles.fields.grants")} />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular">
            {t("masterData.roles.grantSummary", {
              menus: Object.keys(row.original.permissions).length,
              actions: countGrantedActions(row.original.permissions),
            })}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => (
          <span className="block text-right">{t("masterData.fields.actions")}</span>
        ),
        enableGlobalFilter: false,
        cell: ({ row }) => (
          <RowActions>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("masterData.actions.edit")}
                    nativeButton={false}
                    render={<Link href={`/master-data/roles/${row.original.id}`} />}
                  />
                }
              >
                <Pencil className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>{t("masterData.actions.edit")}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("masterData.actions.duplicate")}
                    onClick={() => {
                      const name = t("masterData.roles.copyName", {
                        name: row.original.name,
                      });
                      duplicateRole(row.original.id, name);
                      toast.success(t("masterData.roles.toast.duplicated", { name }));
                    }}
                  />
                }
              >
                <Copy className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>{t("masterData.actions.duplicate")}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    disabled={row.original.isSystem}
                    aria-label={t("masterData.actions.delete")}
                    onClick={() => setConfirm(row.original)}
                  />
                }
              >
                <Trash2 className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>
                {row.original.isSystem
                  ? t("masterData.roles.systemLocked")
                  : t("masterData.actions.delete")}
              </TooltipContent>
            </Tooltip>
          </RowActions>
        ),
      },
    ],
    [t, users, duplicateRole],
  );

  const addButton = (
    <Button nativeButton={false} render={<Link href="/master-data/roles/new" />}>
      <Plus className="size-4" />
      {t("masterData.roles.add")}
    </Button>
  );

  const confirmActiveUsers = confirm ? countActiveUsersByRole(users, confirm.id) : 0;

  return (
    <PageShell width="wide">
      <MasterDataBreadcrumb trail={[{ label: t("masterData.roles.title") }]} />

      <PageHeader
        kicker={t("masterData.kicker")}
        title={t("masterData.roles.title")}
        description={t("masterData.roles.description")}
        actions={
          <>
            <label className="flex items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
              <Switch
                checked={previewEmpty}
                onCheckedChange={(checked) => setPreviewEmpty(Boolean(checked))}
              />
              {t("masterData.previewEmpty")}
            </label>
            {addButton}
          </>
        }
      />

      <DataTable
        columns={columns}
        data={data}
        globalFilter={search}
        onGlobalFilterChange={setSearch}
        toolbar={
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("masterData.roles.searchPlaceholder")}
              className="pl-8"
              aria-label={t("masterData.roles.searchPlaceholder")}
            />
          </div>
        }
        empty={
          <EmptyState
            icon={ShieldCheck}
            title={t("masterData.roles.emptyTitle")}
            body={t("masterData.roles.emptyBody")}
            action={addButton}
          />
        }
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={t("masterData.roles.confirm.deleteTitle")}
        description={
          confirm
            ? t("masterData.roles.confirm.deleteBody", { name: confirm.name })
            : ""
        }
        warning={
          confirmActiveUsers > 0
            ? t("masterData.roles.confirm.inUseWarning", { count: confirmActiveUsers })
            : undefined
        }
        confirmLabel={t("masterData.actions.delete")}
        onConfirm={() => {
          if (!confirm) return;
          deleteRole(confirm.id);
          toast.success(t("masterData.roles.toast.deleted", { name: confirm.name }));
          setConfirm(null);
        }}
      />
    </PageShell>
  );
}
