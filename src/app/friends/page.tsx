import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import FriendsPageClient from "./FriendsPageClient";

export default async function FriendsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  return <FriendsPageClient />;
}
