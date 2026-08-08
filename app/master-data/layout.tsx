import type { ReactNode } from "react";

import { MasterDataProvider } from "@/app/master-data/store";

/**
 * Holds the shared in-memory store so edits survive navigation between the
 * three lists, the role editor and the corporation detail page.
 */
export default function MasterDataLayout({ children }: { children: ReactNode }) {
  return <MasterDataProvider>{children}</MasterDataProvider>;
}
