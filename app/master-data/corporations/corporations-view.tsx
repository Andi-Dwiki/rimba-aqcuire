"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Building2, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { CorporationFormDialog } from "@/app/master-data/corporations/corporation-form-dialog";
import { useMasterData } from "@/app/master-data/store";
import { useT } from "@/components/language-provider";
import { DataTable, SortableHeader } from "@/components/master-data/data-table";
import { MasterDataBreadcrumb } from "@/components/master-data/master-data-breadcrumb";
import {
  ConfirmDialog,
  EmptyState,
  RowActions,
  StatusBadge,
} from "@/components/master-data/primitives";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { countUsersByCorporation, type MasterCorporation } from "@/lib/master-data";
import type { CorporationFormValues } from "@/lib/validation/master-data";

const ALL = "__all__";

export function CorporationsView() {
  const t = useT();
  const {
    corporations,
    users,
    createCorporation,
    updateCorporation,
    deleteCorporation,
  } = useMasterData();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [previewEmpty, setPreviewEmpty] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MasterCorporation | null>(null);
  const [confirm, setConfirm] = useState<MasterCorporation | null>(null);

  const filtered = useMemo(() => {
    if (previewEmpty) return [];
    return corporations.filter(
      (corp) => statusFilter === ALL || corp.status === statusFilter,
    );
  }, [corporations, statusFilter, previewEmpty]);

  const columns = useMemo<ColumnDef<MasterCorporation, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label={t("masterData.corporations.fields.name")}
          />
        ),
        cell: ({ row }) => (
          <Link
            href={`/master-data/corporations/${row.original.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "code",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label={t("masterData.corporations.fields.code")}
          />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono">
            {row.original.code}
          </Badge>
        ),
      },
      {
        id: "address",
        accessorFn: (row) => `${row.address} ${row.city}`,
        header: () => t("masterData.corporations.fields.address"),
        cell: ({ row }) => (
          <div className="max-w-[16rem] min-w-0">
            <p className="truncate text-sm">{row.original.address}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.city}</p>
          </div>
        ),
      },
      {
        id: "contact",
        accessorFn: (row) => `${row.picName} ${row.picEmail} ${row.picPhone}`,
        header: () => t("masterData.corporations.fields.contact"),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-sm">{row.original.picName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.picPhone} · {row.original.picEmail}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label={t("masterData.corporations.fields.status")}
          />
        ),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "userCount",
        accessorFn: (row) => countUsersByCorporation(users, row.id),
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label={t("masterData.corporations.fields.userCount")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-medium tabular">
            {countUsersByCorporation(users, row.original.id)}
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
                    aria-label={t("masterData.actions.detail")}
                    nativeButton={false}
                    render={
                      <Link href={`/master-data/corporations/${row.original.id}`} />
                    }
                  />
                }
              >
                <Eye className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>{t("masterData.actions.detail")}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("masterData.actions.edit")}
                    onClick={() => {
                      setEditing(row.original);
                      setFormOpen(true);
                    }}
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
                    className="text-destructive"
                    aria-label={t("masterData.actions.delete")}
                    onClick={() => setConfirm(row.original)}
                  />
                }
              >
                <Trash2 className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>{t("masterData.actions.delete")}</TooltipContent>
            </Tooltip>
          </RowActions>
        ),
      },
    ],
    [t, users],
  );

  const submitForm = (values: CorporationFormValues) => {
    if (editing) {
      updateCorporation(editing.id, values);
      toast.success(t("masterData.corporations.toast.updated", { name: values.name }));
    } else {
      createCorporation(values);
      toast.success(t("masterData.corporations.toast.created", { name: values.name }));
    }
    setEditing(null);
  };

  const addButton = (
    <Button
      onClick={() => {
        setEditing(null);
        setFormOpen(true);
      }}
    >
      <Plus className="size-4" />
      {t("masterData.corporations.add")}
    </Button>
  );

  const confirmUserCount = confirm ? countUsersByCorporation(users, confirm.id) : 0;

  return (
    <PageShell width="wide">
      <MasterDataBreadcrumb trail={[{ label: t("masterData.corporations.title") }]} />

      <PageHeader
        kicker={t("masterData.kicker")}
        title={t("masterData.corporations.title")}
        description={t("masterData.corporations.description")}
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
        data={filtered}
        globalFilter={search}
        onGlobalFilterChange={setSearch}
        toolbar={
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("masterData.corporations.searchPlaceholder")}
                className="pl-8"
                aria-label={t("masterData.corporations.searchPlaceholder")}
              />
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onValueChange={(next) => setStatusFilter(String(next ?? ALL))}
              >
                <SelectTrigger
                  size="sm"
                  className="w-auto min-w-[9rem]"
                  aria-label={t("masterData.corporations.filters.allStatuses")}
                >
                  <SelectValue>
                    {(current) =>
                      current === "active"
                        ? t("masterData.status.active")
                        : current === "inactive"
                          ? t("masterData.status.inactive")
                          : t("masterData.corporations.filters.allStatuses")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>
                    {t("masterData.corporations.filters.allStatuses")}
                  </SelectItem>
                  <SelectItem value="active">{t("masterData.status.active")}</SelectItem>
                  <SelectItem value="inactive">
                    {t("masterData.status.inactive")}
                  </SelectItem>
                </SelectContent>
              </Select>
              {statusFilter !== ALL ? (
                <Button variant="ghost" size="sm" onClick={() => setStatusFilter(ALL)}>
                  {t("masterData.filters.clear", { count: 1 })}
                </Button>
              ) : null}
            </div>
          </div>
        }
        empty={
          <EmptyState
            icon={Building2}
            title={t("masterData.corporations.emptyTitle")}
            body={t("masterData.corporations.emptyBody")}
            action={addButton}
          />
        }
      />

      <CorporationFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        corporation={editing}
        onSubmit={submitForm}
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={t("masterData.corporations.confirm.deleteTitle")}
        description={
          confirm
            ? t("masterData.corporations.confirm.deleteBody", { name: confirm.name })
            : ""
        }
        warning={
          confirmUserCount > 0
            ? t("masterData.corporations.confirm.inUseWarning", {
                count: confirmUserCount,
              })
            : undefined
        }
        confirmLabel={t("masterData.actions.delete")}
        onConfirm={() => {
          if (!confirm) return;
          deleteCorporation(confirm.id);
          toast.success(
            t("masterData.corporations.toast.deleted", { name: confirm.name }),
          );
          setConfirm(null);
        }}
      />
    </PageShell>
  );
}
