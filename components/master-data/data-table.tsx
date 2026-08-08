"use client";

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const PAGE_SIZES = [5, 10, 25, 50];

/**
 * The shadcn/ui data table recipe — TanStack Table for sorting, filtering and
 * pagination over the shared <Table> primitives. All three master-data lists
 * render through this so they behave identically.
 *
 * Two different "nothing to show" states are deliberate: `empty` is the real
 * empty state (no records exist at all, so it carries the CTA), while a filter
 * that matches nothing keeps the toolbar and shows a single explanatory row —
 * hiding the toolbar there would strand the user with no way to clear it.
 */
export function DataTable<TData>({
  columns,
  data,
  globalFilter,
  onGlobalFilterChange,
  toolbar,
  empty,
  initialPageSize = 10,
  className,
}: {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  globalFilter?: string;
  onGlobalFilterChange?: (value: string) => void;
  /** Search box and filter dropdowns, rendered above the table. */
  toolbar?: ReactNode;
  /** Shown instead of the table when there are no records at all. */
  empty?: ReactNode;
  initialPageSize?: number;
  className?: string;
}) {
  const t = useT();
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: globalFilter ?? "" },
    onSortingChange: setSorting,
    onGlobalFilterChange: (updater) => {
      if (!onGlobalFilterChange) return;
      const next =
        typeof updater === "function" ? updater(globalFilter ?? "") : updater;
      onGlobalFilterChange(String(next ?? ""));
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  if (data.length === 0 && empty) {
    return <div className={className}>{empty}</div>;
  }

  const rows = table.getRowModel().rows;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className={cn("space-y-4", className)}>
      {toolbar}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead key={header.id} className="whitespace-nowrap">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length > 0 ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="h-28 text-center text-sm text-muted-foreground"
                >
                  {t("masterData.table.noMatches")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {t("masterData.table.showing", {
            shown: rows.length,
            total: table.getFilteredRowModel().rows.length,
          })}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {t("masterData.table.rowsPerPage")}
            </span>
            <Select
              value={String(table.getState().pagination.pageSize)}
              onValueChange={(value) => table.setPageSize(Number(value))}
            >
              <SelectTrigger size="sm" className="w-[4.5rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <span className="text-xs text-muted-foreground tabular">
            {t("masterData.table.pageOf", {
              page: table.getState().pagination.pageIndex + 1,
              total: pageCount,
            })}
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label={t("masterData.table.previous")}
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("masterData.table.next")}
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Sortable column header: click to cycle ascending → descending → unsorted. */
export function SortableHeader<TData, TValue>({
  column,
  label,
}: {
  column: Column<TData, TValue>;
  label: string;
}) {
  const sorted = column.getIsSorted();
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown;

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 h-8 px-2 font-medium data-[sorted=true]:text-foreground"
      data-sorted={sorted !== false}
      onClick={() => {
        if (sorted === "asc") column.toggleSorting(true);
        else if (sorted === "desc") column.clearSorting();
        else column.toggleSorting(false);
      }}
    >
      {label}
      <Icon
        className={cn("size-3.5", sorted === false && "text-muted-foreground/60")}
      />
    </Button>
  );
}
