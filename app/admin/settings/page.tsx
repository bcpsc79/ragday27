import { saveProduct, saveSettings } from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { ActionForm } from "@/components/admin/action-form";
import { unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";

type Product = {
  id: string;
  name: string;
  price: number;
  active: boolean;
};

type Settings = {
  fee: number;
  food_share: number;
  white_shirt_price: number;
  bkash_number: string;
  bkash_method: string;
};

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const settings = unwrap<Settings>(
    await supabase.from("settings").select("*").single(),
  );
  const products = unwrap<Product[]>(
    await supabase
      .from("products")
      .select("id, name, price, active")
      .order("sort"),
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
          label="Base fee, food included (taka)"
          type="number"
          min={1}
          step={1}
          defaultValue={settings.fee || undefined}
          required
        />
        <MozInputText
          name="food_share"
          label="Food share, taken off the fee when a student skips food (taka)"
          type="number"
          min={0}
          step={1}
          defaultValue={settings.food_share}
          required
        />
        <MozInputText
          name="white_shirt_price"
          label="White shirt price, for girls (taka)"
          type="number"
          min={0}
          step={1}
          defaultValue={settings.white_shirt_price}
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

      <h2>Items</h2>
      <p>
        Prices for the extras on the join page. A price change applies to new
        orders only. Turn an item off to stop selling it. Orders already placed
        keep the price they were made at.
      </p>
      {products.map((product) => (
        <ActionForm key={product.id} action={saveProduct}>
          <input type="hidden" name="id" value={product.id} />
          <strong>{product.name}</strong>
          <input
            name="price"
            type="number"
            min={0}
            step={1}
            defaultValue={product.price}
            aria-label={`${product.name} price in taka`}
          />
          <label>
            <input
              name="active"
              type="checkbox"
              defaultChecked={product.active}
            />{" "}
            On sale
          </label>
          <button className="rd-admin-button">Save</button>
        </ActionForm>
      ))}
    </>
  );
}
