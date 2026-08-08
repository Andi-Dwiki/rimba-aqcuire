import { redirect } from "next/navigation";

/** The parent menu has no landing page of its own — open the first sub-menu. */
export default function MasterDataIndexPage() {
  redirect("/master-data/users");
}
