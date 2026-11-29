import { ActionForm } from "@/components/admin/action-form";
import { Avatar } from "@/components/admin/parts";
import { PhotoField } from "@/components/admin/photo-field";
import { requireStaff } from "@/lib/auth";
import { setAvatar } from "@/app/admin/actions";

export default async function Photo() {
  const { staff } = await requireStaff();

  return (
    <>
      <h1>Your photo</h1>
      <p>It shows with your name on the homepage, under Meet the Crew.</p>
      <Avatar url={staff.avatar_url} />
      <ActionForm action={setAvatar} reset className="rd-admin-form">
        <PhotoField />
      </ActionForm>
    </>
  );
}
