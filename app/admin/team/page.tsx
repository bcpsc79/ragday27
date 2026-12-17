import {
  changeRole,
  createStaff,
  resetPassword,
  setStaffActive,
} from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { ActionForm } from "@/components/admin/action-form";
import { Avatar, Table, Tag, unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";

type Member = {
  id: string;
  full_name: string;
  role: string;
  active: boolean;
  avatar_url: string | null;
};

export default async function Team() {
  const { supabase, staff } = await requireAdmin();
  const members = unwrap<Member[]>(
    await supabase
      .from("profiles")
      .select("id, full_name, role, active, avatar_url")
      .order("full_name"),
  );

  return (
    <>
      <h1>Team</h1>
      <p>
        Make an account, then tell the person their email and password. They can
        change the password after signing in.
      </p>
      <ActionForm
        action={createStaff}
        reset
        className="rd-admin-form rd-admin-form--yellow"
      >
        <MozInputText name="full_name" label="Name" maxLength={80} required />
        <MozInputText name="email" label="Email" type="email" required />
        <MozInputText
          name="password"
          label="First password"
          description="8 characters or more."
          minLength={8}
          autoComplete="off"
          required
        />
        <MozSelect
          name="role"
          label="Role"
          options={[
            { value: "manager", label: "Manager" },
            { value: "senior_manager", label: "Senior manager" },
            { value: "admin", label: "Admin" },
          ]}
        />
        <MozButton type="submit">Make account</MozButton>
      </ActionForm>

      <h2>People</h2>
      <Table
        empty="Nobody yet."
        head={["Name", "Role", "Account", "Actions"]}
        rows={members.map((member) => {
          const id = <input type="hidden" name="id" value={member.id} />;
          return {
            key: member.id,
            cells: [
              <div className="rd-admin-person" key="name">
                <Avatar url={member.avatar_url} />
                {member.full_name}
              </div>,
              member.role,
              <Tag key="state">{member.active ? "on" : "off"}</Tag>,
              member.id === staff.id ? (
                "This is you"
              ) : (
                <>
                  <ActionForm action={setStaffActive}>
                    {id}
                    <input
                      type="hidden"
                      name="active"
                      value={member.active ? "no" : "yes"}
                    />
                    <button className="rd-admin-button">
                      {member.active ? "Switch off" : "Switch on"}
                    </button>
                  </ActionForm>
                  <ActionForm action={changeRole}>
                    {id}
                    <select name="role" defaultValue={member.role} aria-label={`Role for ${member.full_name}`}>
                      <option value="manager">Manager</option>
                      <option value="senior_manager">Senior manager</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button className="rd-admin-button">Change role</button>
                  </ActionForm>
                  <ActionForm action={resetPassword} reset>
                    {id}
                    <input
                      name="password"
                      minLength={8}
                      autoComplete="off"
                      aria-label={`New password for ${member.full_name}`}
                      placeholder="New password"
                      required
                    />
                    <button className="rd-admin-button">Set password</button>
                  </ActionForm>
                </>
              ),
            ],
          };
        })}
      />
    </>
  );
}
