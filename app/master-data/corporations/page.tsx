import type { Metadata } from "next";

import { CorporationsView } from "@/app/master-data/corporations/corporations-view";

export const metadata: Metadata = {
  title: "Manajemen Korporasi · Master Data",
};

export default function MasterDataCorporationsPage() {
  return <CorporationsView />;
}
