"use client";

import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Mail,
  MapPin,
  Phone,
  User,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useMasterData } from "@/app/master-data/store";
import { useT } from "@/components/language-provider";
import { MasterDataBreadcrumb } from "@/components/master-data/master-data-breadcrumb";
import { EmptyState, StatusBadge } from "@/components/master-data/primitives";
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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function CorporationDetail() {
  const t = useT();
  const params = useParams<{ id: string }>();
  const { corporations, users, roles } = useMasterData();

  const corporation = corporations.find((corp) => corp.id === params.id) ?? null;

  if (!corporation) {
    return (
      <PageShell>
        <MasterDataBreadcrumb
          trail={[
            {
              label: t("masterData.corporations.title"),
              href: "/master-data/corporations",
            },
            { label: t("masterData.notFound.title") },
          ]}
        />
        <EmptyState
          icon={Building2}
          title={t("masterData.notFound.title")}
          body={t("masterData.notFound.corporationBody")}
          action={
            <Button
              nativeButton={false}
              render={<Link href="/master-data/corporations" />}
            >
              {t("masterData.notFound.backToCorporations")}
            </Button>
          }
        />
      </PageShell>
    );
  }

  const related = users.filter((user) => user.corporationId === corporation.id);
  const roleName = (id: string) => roles.find((role) => role.id === id)?.name ?? "—";

  return (
    <PageShell width="wide">
      <MasterDataBreadcrumb
        trail={[
          {
            label: t("masterData.corporations.title"),
            href: "/master-data/corporations",
          },
          { label: corporation.name },
        ]}
      />

      <PageHeader
        kicker={t("masterData.corporations.detail.kicker")}
        title={corporation.name}
        description={corporation.notes || t("masterData.corporations.detail.noNotes")}
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/master-data/corporations" />}
          >
            <ArrowLeft className="size-4" />
            {t("masterData.corporations.detail.backToList")}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {t("masterData.corporations.detail.profile")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                {corporation.logoUrl ? (
                  <Image
                    src={corporation.logoUrl}
                    alt=""
                    width={56}
                    height={56}
                    unoptimized
                    className="size-14 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex size-14 items-center justify-center rounded-lg bg-muted">
                    <Building2 className="size-6 text-muted-foreground" />
                  </span>
                )}
                <div className="min-w-0">
                  <Badge variant="outline" className="font-mono">
                    {corporation.code}
                  </Badge>
                  <div className="mt-1">
                    <StatusBadge status={corporation.status} />
                  </div>
                </div>
              </div>

              <Separator />

              <DetailRow
                icon={MapPin}
                label={t("masterData.corporations.fields.address")}
                value={`${corporation.address}, ${corporation.city}`}
              />
              <DetailRow
                icon={CalendarClock}
                label={t("masterData.corporations.detail.registered")}
                value={new Date(corporation.createdAt).toLocaleDateString()}
                suppressHydrationWarning
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {t("masterData.corporations.form.picTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <DetailRow
                icon={User}
                label={t("masterData.corporations.fields.picName")}
                value={corporation.picName}
              />
              <DetailRow
                icon={Phone}
                label={t("masterData.corporations.fields.picPhone")}
                value={corporation.picPhone}
              />
              <DetailRow
                icon={Mail}
                label={t("masterData.corporations.fields.picEmail")}
                value={corporation.picEmail}
              />
            </CardContent>
          </Card>
        </div>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Users className="size-5" />
              {t("masterData.corporations.detail.usersTitle")}
            </CardTitle>
            <CardDescription>
              {t("masterData.corporations.detail.usersDescription", {
                count: related.length,
                name: corporation.name,
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {related.length === 0 ? (
              <EmptyState
                icon={Users}
                title={t("masterData.corporations.detail.noUsersTitle")}
                body={t("masterData.corporations.detail.noUsersBody")}
                action={
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href="/master-data/users" />}
                  >
                    {t("masterData.corporations.detail.manageUsers")}
                  </Button>
                }
              />
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>{t("masterData.users.fields.fullName")}</TableHead>
                      <TableHead>{t("masterData.users.fields.email")}</TableHead>
                      <TableHead>{t("masterData.users.fields.role")}</TableHead>
                      <TableHead>{t("masterData.users.fields.status")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {related.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <p className="font-medium">{user.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            @{user.username}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {user.email}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{roleName(user.roleId)}</Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={user.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  suppressHydrationWarning,
}: {
  icon: typeof Building2;
  label: string;
  value: string;
  suppressHydrationWarning?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-sm" suppressHydrationWarning={suppressHydrationWarning}>
          {value}
        </p>
      </div>
    </div>
  );
}
