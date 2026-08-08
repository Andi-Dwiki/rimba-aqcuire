"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { RoleEditor } from "@/app/master-data/roles/role-editor";
import { useMasterData } from "@/app/master-data/store";
import { useT } from "@/components/language-provider";
import { EmptyState } from "@/components/master-data/primitives";
import { MasterDataBreadcrumb } from "@/components/master-data/master-data-breadcrumb";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

/**
 * The roles live in the client-side store, so the record is resolved here
 * rather than on the server. A role deleted in another tab of the same session
 * (or an id typed by hand) lands on the missing-record state instead of a crash.
 */
export function RoleEditorLoader() {
  const t = useT();
  const params = useParams<{ id: string }>();
  const { roles } = useMasterData();
  const role = roles.find((item) => item.id === params.id) ?? null;

  if (!role) {
    return (
      <PageShell>
        <MasterDataBreadcrumb
          trail={[
            { label: t("masterData.roles.title"), href: "/master-data/roles" },
            { label: t("masterData.notFound.title") },
          ]}
        />
        <EmptyState
          icon={ShieldAlert}
          title={t("masterData.notFound.title")}
          body={t("masterData.notFound.roleBody")}
          action={
            <Button nativeButton={false} render={<Link href="/master-data/roles" />}>
              {t("masterData.notFound.backToRoles")}
            </Button>
          }
        />
      </PageShell>
    );
  }

  return <RoleEditor role={role} />;
}
