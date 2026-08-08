import type { Metadata } from "next";

import { RoleEditorLoader } from "@/app/master-data/roles/[id]/role-editor-loader";

export const metadata: Metadata = {
  title: "Ubah Role · Master Data",
};

export default function EditRolePage() {
  return <RoleEditorLoader />;
}
