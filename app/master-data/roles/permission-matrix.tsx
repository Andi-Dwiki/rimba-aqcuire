"use client";

import { CornerDownRight } from "lucide-react";
import { Fragment } from "react";

import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ACTIONS,
  MENU_TREE,
  flattenMenu,
  type MenuNode,
  type PermissionAction,
  type Permissions,
} from "@/lib/master-data";
import { cn } from "@/lib/utils";

/**
 * One row per menu (nested rows for sub-menus) with a checkbox per action.
 *
 * Two consistency rules are enforced as the boxes are ticked, because a saved
 * config that breaks them would be meaningless rather than merely unusual:
 *   - granting create/edit/delete implies view, and
 *   - clearing view clears every other action on that menu.
 */
export function PermissionMatrix({
  value,
  onChange,
}: {
  value: Permissions;
  onChange: (next: Permissions) => void;
}) {
  const t = useT();

  const actionsFor = (id: string) => value[id] ?? [];
  const has = (id: string, action: PermissionAction) => actionsFor(id).includes(action);

  const toggle = (id: string, action: PermissionAction, checked: boolean) => {
    const current = new Set(actionsFor(id));

    if (checked) {
      current.add(action);
      if (action !== "view") current.add("view");
    } else {
      current.delete(action);
      if (action === "view") current.clear();
    }

    const next = { ...value };
    if (current.size === 0) delete next[id];
    else next[id] = ACTIONS.filter((a) => current.has(a));
    onChange(next);
  };

  /** Tick or clear every action on one menu at once. */
  const toggleRow = (id: string, checked: boolean) => {
    const next = { ...value };
    if (checked) next[id] = [...ACTIONS];
    else delete next[id];
    onChange(next);
  };

  const setAll = (grant: boolean) => {
    if (!grant) return onChange({});
    onChange(
      Object.fromEntries(flattenMenu().map((node) => [node.id, [...ACTIONS]])) as Permissions,
    );
  };

  const grantedCount = Object.keys(value).length;
  const totalMenus = flattenMenu().length;

  const renderRow = (node: MenuNode, depth: number) => {
    const rowActions = actionsFor(node.id);
    const allTicked = rowActions.length === ACTIONS.length;

    return (
      <Fragment key={node.id}>
        <TableRow>
          <TableCell className={cn("align-middle", depth > 0 && "pl-8")}>
            <div className="flex items-center gap-2">
              {depth > 0 ? (
                <CornerDownRight className="size-3.5 shrink-0 text-muted-foreground/60" />
              ) : null}
              <div className="min-w-0">
                <p
                  className={cn(
                    "truncate text-sm",
                    depth === 0 ? "font-medium" : "font-normal",
                  )}
                >
                  {t(`masterData.menus.${node.id}`)}
                </p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {node.href}
                </p>
              </div>
            </div>
          </TableCell>

          {ACTIONS.map((action) => (
            <TableCell key={action} className="text-center align-middle">
              <Checkbox
                checked={has(node.id, action)}
                onCheckedChange={(checked) =>
                  toggle(node.id, action, Boolean(checked))
                }
                aria-label={`${t(`masterData.menus.${node.id}`)} — ${t(
                  `masterData.roles.actions.${action}`,
                )}`}
              />
            </TableCell>
          ))}

          <TableCell className="text-right align-middle">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => toggleRow(node.id, !allTicked)}
            >
              {allTicked
                ? t("masterData.roles.matrix.clearRow")
                : t("masterData.roles.matrix.allRow")}
            </Button>
          </TableCell>
        </TableRow>
        {(node.children ?? []).map((child) => renderRow(child, depth + 1))}
      </Fragment>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {t("masterData.roles.matrix.summary", {
            granted: grantedCount,
            total: totalMenus,
          })}
        </p>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="sm" onClick={() => setAll(true)}>
            {t("masterData.roles.matrix.selectAll")}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setAll(false)}>
            {t("masterData.roles.matrix.clearAll")}
          </Button>
        </div>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="min-w-[14rem]">
                {t("masterData.roles.matrix.menu")}
              </TableHead>
              {ACTIONS.map((action) => (
                <TableHead key={action} className="w-20 text-center">
                  {t(`masterData.roles.actions.${action}`)}
                </TableHead>
              ))}
              <TableHead className="w-24 text-right">
                {t("masterData.roles.matrix.shortcut")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{MENU_TREE.map((node) => renderRow(node, 0))}</TableBody>
        </Table>
      </div>
    </div>
  );
}
