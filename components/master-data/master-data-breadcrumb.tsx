"use client";

import Link from "next/link";
import { Fragment } from "react";

import { useT } from "@/components/language-provider";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/**
 * Master Data > Manajemen Pengguna > Edit …
 *
 * The root crumb is always "Master Data" and the last entry is always the
 * current page, so callers only pass what sits between them.
 */
export function MasterDataBreadcrumb({
  trail,
}: {
  /** Ancestors, nearest last. A `href` makes the crumb a link. */
  trail: { label: string; href?: string }[];
}) {
  const t = useT();

  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        <BreadcrumbItem>
          <span className="text-muted-foreground">{t("masterData.title")}</span>
        </BreadcrumbItem>
        {trail.map((crumb, index) => {
          const isLast = index === trail.length - 1;
          return (
            <Fragment key={`${crumb.label}-${index}`}>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {isLast || !crumb.href ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>
                    {crumb.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
