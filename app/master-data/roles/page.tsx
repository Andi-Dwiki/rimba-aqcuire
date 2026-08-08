import type { Metadata } from "next";

import { RolesView } from "@/app/master-data/roles/roles-view";

export const metadata: Metadata = {
  title: "Manajemen Role · Master Data",
};

export default function MasterDataRolesPage() {
  return <RolesView />;
}
