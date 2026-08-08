"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  UserX,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useMasterData } from "@/app/master-data/store";
import { UserFormDialog } from "@/app/master-data/users/user-form-dialog";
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
import type { MasterUser } from "@/lib/master-data";
import type { UserFormValues } from "@/lib/validation/master-data";

const ALL = "__all__";

export function UsersView() {
  const t = useT();
  const {
    users,
    roles,
    corporations,
    createUser,
    updateUser,
    deleteUser,
    setUserStatus,
  } = useMasterData();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [corpFilter, setCorpFilter] = useState<string>(ALL);
  /** Demo switch so the empty state can be inspected without deleting rows. */
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MasterUser | null>(null);
  const [confirm, setConfirm] = useState<
    { kind: "delete" | "deactivate"; user: MasterUser } | null
  >(null);

  const roleName = (id: string) => roles.find((role) => role.id === id)?.name ?? "—";
  const corpName = (id: string | null) =>
    id ? (corporations.find((corp) => corp.id === id)?.name ?? "—") : null;

  const filtered = useMemo(() => {
    if (previewEmpty) return [];
    return users.filter((user) => {
      if (roleFilter !== ALL && user.roleId !== roleFilter) return false;
      if (statusFilter !== ALL && user.status !== statusFilter) return false;
      if (corpFilter !== ALL) {
        const target = corpFilter === "none" ? null : corpFilter;
        if (user.corporationId !== target) return false;
      }
      return true;
    });
  }, [users, roleFilter, statusFilter, corpFilter, previewEmpty]);

  const columns = useMemo<ColumnDef<MasterUser, unknown>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.users.fields.fullName")} />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.fullName}</p>
            <p className="text-xs text-muted-foreground">@{row.original.username}</p>
          </div>
        ),
      },
      {
        accessorKey: "email",
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.users.fields.email")} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.email}</span>
        ),
      },
      {
        id: "role",
        accessorFn: (row) => roleName(row.roleId),
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.users.fields.role")} />
        ),
        cell: ({ row }) => <Badge variant="outline">{roleName(row.original.roleId)}</Badge>,
      },
      {
        id: "corporation",
        accessorFn: (row) => corpName(row.corporationId) ?? "",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label={t("masterData.users.fields.corporation")}
          />
        ),
        cell: ({ row }) => {
          const name = corpName(row.original.corporationId);
          return name ? (
            <span className="text-sm">{name}</span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {t("masterData.users.form.noCorporation")}
            </span>
          );
        },
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.users.fields.status")} />
        ),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "lastLoginAt",
        header: ({ column }) => (
          <SortableHeader column={column} label={t("masterData.users.fields.lastLogin")} />
        ),
        cell: ({ row }) => (
          <span
            className="text-xs text-muted-foreground tabular"
            suppressHydrationWarning
          >
            {row.original.lastLoginAt
              ? new Date(row.original.lastLoginAt).toLocaleString()
              : t("masterData.users.neverLoggedIn")}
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
                    aria-label={t("masterData.users.actions.resetPassword")}
                    onClick={() =>
                      toast.success(
                        t("masterData.users.toast.passwordReset", {
                          name: row.original.fullName,
                        }),
                        { description: t("masterData.users.toast.passwordResetHint") },
                      )
                    }
                  />
                }
              >
                <KeyRound className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>
                {t("masterData.users.actions.resetPassword")}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={
                      row.original.status === "active"
                        ? t("masterData.users.actions.deactivate")
                        : t("masterData.users.actions.activate")
                    }
                    onClick={() => {
                      // Switching someone back on is harmless, so only the
                      // deactivation asks for confirmation.
                      if (row.original.status === "active") {
                        setConfirm({ kind: "deactivate", user: row.original });
                        return;
                      }
                      setUserStatus(row.original.id, "active");
                      toast.success(
                        t("masterData.users.toast.activated", {
                          name: row.original.fullName,
                        }),
                      );
                    }}
                  />
                }
              >
                {row.original.status === "active" ? (
                  <UserX className="size-3.5" />
                ) : (
                  <UserCheck className="size-3.5" />
                )}
              </TooltipTrigger>
              <TooltipContent>
                {row.original.status === "active"
                  ? t("masterData.users.actions.deactivate")
                  : t("masterData.users.actions.activate")}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    aria-label={t("masterData.actions.delete")}
                    onClick={() => setConfirm({ kind: "delete", user: row.original })}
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
    // roleName/corpName close over roles+corporations, so both belong here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, roles, corporations, setUserStatus],
  );

  const submitForm = (values: UserFormValues) => {
    const draft = {
      fullName: values.fullName,
      email: values.email,
      username: values.username,
      roleId: values.roleId,
      corporationId: values.corporationId || null,
      status: values.status,
    };
    if (editing) {
      updateUser(editing.id, draft);
      toast.success(t("masterData.users.toast.updated", { name: values.fullName }));
    } else {
      createUser(draft);
      toast.success(t("masterData.users.toast.created", { name: values.fullName }), {
        description:
          values.passwordMode === "firstLogin"
            ? t("masterData.users.toast.createdFirstLogin")
            : t("masterData.users.toast.createdPassword"),
      });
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
      {t("masterData.users.add")}
    </Button>
  );

  const activeFilters =
    (roleFilter !== ALL ? 1 : 0) +
    (statusFilter !== ALL ? 1 : 0) +
    (corpFilter !== ALL ? 1 : 0);

  return (
    <PageShell width="wide">
      <MasterDataBreadcrumb trail={[{ label: t("masterData.users.title") }]} />

      <PageHeader
        kicker={t("masterData.kicker")}
        title={t("masterData.users.title")}
        description={t("masterData.users.description")}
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
                placeholder={t("masterData.users.searchPlaceholder")}
                className="pl-8"
                aria-label={t("masterData.users.searchPlaceholder")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                value={roleFilter}
                onChange={setRoleFilter}
                allLabel={t("masterData.users.filters.allRoles")}
                options={roles.map((role) => ({ value: role.id, label: role.name }))}
              />
              <FilterSelect
                value={statusFilter}
                onChange={setStatusFilter}
                allLabel={t("masterData.users.filters.allStatuses")}
                options={[
                  { value: "active", label: t("masterData.status.active") },
                  { value: "inactive", label: t("masterData.status.inactive") },
                ]}
              />
              <FilterSelect
                value={corpFilter}
                onChange={setCorpFilter}
                allLabel={t("masterData.users.filters.allCorporations")}
                options={[
                  { value: "none", label: t("masterData.users.form.noCorporation") },
                  ...corporations.map((corp) => ({
                    value: corp.id,
                    label: corp.name,
                  })),
                ]}
              />
              {activeFilters > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRoleFilter(ALL);
                    setStatusFilter(ALL);
                    setCorpFilter(ALL);
                  }}
                >
                  {t("masterData.filters.clear", { count: activeFilters })}
                </Button>
              ) : null}
            </div>
          </div>
        }
        empty={
          <EmptyState
            icon={previewEmpty ? Users : UserCog}
            title={t("masterData.users.emptyTitle")}
            body={t("masterData.users.emptyBody")}
            action={addButton}
          />
        }
      />

      <UserFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        user={editing}
        roles={roles}
        corporations={corporations}
        onSubmit={submitForm}
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm?.kind === "deactivate"
            ? t("masterData.users.confirm.deactivateTitle")
            : t("masterData.users.confirm.deleteTitle")
        }
        description={
          confirm
            ? confirm.kind === "deactivate"
              ? t("masterData.users.confirm.deactivateBody", {
                  name: confirm.user.fullName,
                })
              : t("masterData.users.confirm.deleteBody", { name: confirm.user.fullName })
            : ""
        }
        warning={
          confirm?.kind === "delete"
            ? t("masterData.users.confirm.deleteWarning")
            : undefined
        }
        confirmLabel={
          confirm?.kind === "deactivate"
            ? t("masterData.users.actions.deactivate")
            : t("masterData.actions.delete")
        }
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === "deactivate") {
            setUserStatus(confirm.user.id, "inactive");
            toast.success(
              t("masterData.users.toast.deactivated", { name: confirm.user.fullName }),
            );
          } else {
            deleteUser(confirm.user.id);
            toast.success(
              t("masterData.users.toast.deleted", { name: confirm.user.fullName }),
            );
          }
          setConfirm(null);
        }}
      />
    </PageShell>
  );
}

/** Filter dropdown with an "all" entry pinned to the top. */
function FilterSelect({
  value,
  onChange,
  allLabel,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(String(next ?? ALL))}>
      <SelectTrigger size="sm" className="w-auto min-w-[9rem]" aria-label={allLabel}>
        <SelectValue>
          {(current) =>
            options.find((option) => option.value === current)?.label ?? allLabel
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
