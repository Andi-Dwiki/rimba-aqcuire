import type { Metadata } from "next";

import { CorporationDetail } from "@/app/master-data/corporations/[id]/corporation-detail";

export const metadata: Metadata = {
  title: "Detail Korporasi · Master Data",
};

export default function CorporationDetailPage() {
  return <CorporationDetail />;
}
