import { requireStaff } from "@/lib/auth/staff";
import { MyProfile } from "@/components/admin/my-profile";

export const metadata = { title: "Mi perfil", robots: { index: false, follow: false } };

export default async function Page() {
  const profile = await requireStaff();
  return <MyProfile profile={profile} />;
}
