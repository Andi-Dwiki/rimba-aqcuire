import type { Metadata } from "next";

import { UsersView } from "@/app/master-data/users/users-view";

export const metadata: Metadata = {
  title: "Manajemen Pengguna · Master Data",
};

export default function MasterDataUsersPage() {
  return <UsersView />;
}
