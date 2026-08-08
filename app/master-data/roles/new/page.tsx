import type { Metadata } from "next";

import { RoleEditor } from "@/app/master-data/roles/role-editor";

export const metadata: Metadata = {
  title: "Tambah Role · Master Data",
};

export default function NewRolePage() {
  return <RoleEditor role={null} />;
}
