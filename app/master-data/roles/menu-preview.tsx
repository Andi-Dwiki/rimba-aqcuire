"use client";

import { EyeOff, Lock } from "lucide-react";

import { useT } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { visibleMenus, type Permissions, type VisibleMenu } from "@/lib/master-data";

/**
 * Mock navigation showing what this role would actually see.
 *
 * Nothing here changes the real menu — permission enforcement is out of scope
 * for this pass. It exists so the person editing the matrix can tell at a
 * glance whether the configuration makes sense.
 */
export function MenuPreview({ permissions }: { permissions: Permissions }) {
  const t = useT();
  const menus = visibleMenus(permissions);

  if (menus.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-10 text-center">
        <EyeOff className="size-5 text-muted-foreground" />
        <p className="text-sm font-medium">{t("masterData.roles.preview.emptyTitle")}</p>
        <p className="max-w-[15rem] text-xs text-muted-foreground">
          {t("masterData.roles.preview.emptyBody")}
        </p>
      </div>
    );
  }

  return (
    <nav className="space-y-1 rounded-lg border bg-muted/30 p-2">
      {menus.map((node) => (
        <PreviewItem key={node.id} node={node} permissions={permissions} depth={0} />
      ))}
    </nav>
  );
}

function PreviewItem({
  node,
  permissions,
  depth,
}: {
  node: VisibleMenu;
  permissions: Permissions;
  depth: number;
}) {
  const t = useT();
  const granted = permissions[node.id] ?? [];
  // A parent kept only because a child survived is shown greyed out — the role
  // reaches the section but cannot open the parent page itself.
  const passthrough = !granted.includes("view");
  const extras = granted.filter((action) => action !== "view");

  return (
    <div>
      <div
        className="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5"
        style={{ paddingLeft: `${0.625 + depth * 0.75}rem` }}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {passthrough ? (
            <Lock className="size-3 shrink-0 text-muted-foreground/70" />
          ) : null}
          <span
            className={
              passthrough
                ? "truncate text-sm text-muted-foreground/70"
                : "truncate text-sm"
            }
          >
            {t(`masterData.menus.${node.id}`)}
          </span>
        </span>
        {extras.length > 0 ? (
          <span className="flex shrink-0 gap-1">
            {extras.map((action) => (
              <Badge key={action} variant="secondary" className="px-1.5 text-[10px]">
                {t(`masterData.roles.actionsShort.${action}`)}
              </Badge>
            ))}
          </span>
        ) : null}
      </div>
      {node.children.map((child) => (
        <PreviewItem
          key={child.id}
          node={child}
          permissions={permissions}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}
