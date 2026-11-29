import { saveSettings } from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { ActionForm } from "@/components/admin/action-form";
import { unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";

type Settings = {
  fee: number;
  bkash_number: string;
  bkash_method: string;
};

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const settings = unwrap<Settings>(
    await supabase.from("settings").select("*").single(),
  );

  return (
    <>
      <h1>Settings</h1>
      <p>
        Registration on the join page opens once the fee and the bKash number
        are saved.
      </p>
      <ActionForm action={saveSettings} className="rd-admin-form">
        <MozInputText
          name="fee"
          label="Fee per student (taka)"
          type="number"
          min={1}
          step={1}
          defaultValue={settings.fee || undefined}
          required
        />
        <MozInputText
          name="bkash_number"
          label="bKash number that receives money"
          inputMode="numeric"
          defaultValue={settings.bkash_number}
          required
        />
        <MozSelect
          name="bkash_method"
          label="Students should use"
          options={["Send Money", "Payment"]}
          defaultValue={settings.bkash_method}
        />
        <MozButton type="submit">Save</MozButton>
      </ActionForm>
    </>
  );
}
