import {
  deleteFeeItem,
  retryEmails,
  saveFeeItem,
  saveProduct,
  saveSettings,
} from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { ActionForm } from "@/components/admin/action-form";
import { unwrap } from "@/components/admin/parts";
import { ImageViewer } from "@/components/image-viewer";
import { IMAGE_ACCEPT, IMAGE_HINT } from "@/lib/images";
import { taka } from "@/lib/money";
import { requireAdmin } from "@/lib/auth";

type Product = {
  id: string;
  name: string;
  price: number;
  active: boolean;
  image_url: string | null;
};

type Settings = {
  fee: number;
  white_shirt_price: number;
  students: number;
  bkash_number: string;
  bkash_method: string;
};

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const settings = unwrap<Settings>(
    await supabase.from("settings").select("*").single(),
  );
  const feeItems = unwrap<{ id: string; name: string; cost: number }[]>(
    await supabase.from("fee_items").select("id, name, cost").order("sort"),
  );
  const batch = feeItems.reduce((sum, item) => sum + item.cost, 0);
  const share = Math.ceil(batch / settings.students);
  const products = unwrap<Product[]>(
    await supabase
      .from("products")
      .select("id, name, price, active, image_url")
      .order("sort"),
  );
  const { count: failedEmailCount } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .in("payment_status", ["paid", "rejected"])
    .is("payment_email_sent_at", null);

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
          name="students"
          label="Students who share the costs"
          type="number"
          min={1}
          step={1}
          defaultValue={settings.students}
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

      <h2>What the fee pays for</h2>
      <p>
        This is the cost table students see on the join page. The costs add up
        to {taka(batch)}, which is {taka(share)} each for {settings.students}{" "}
        students. The fee above is {taka(settings.fee)}.
        {share !== settings.fee &&
          " They don’t match. Change the fee or a cost."}
      </p>
      {feeItems.map((item) => (
        <div key={item.id}>
          <ActionForm action={saveFeeItem}>
            <input type="hidden" name="id" value={item.id} />
            <input
              name="name"
              defaultValue={item.name}
              maxLength={80}
              aria-label="Cost name"
            />
            <input
              name="cost"
              type="number"
              min={0}
              step={1}
              defaultValue={item.cost}
              aria-label={`${item.name} cost in taka`}
            />
            <button className="rd-admin-button">Save</button>
          </ActionForm>
          <ActionForm action={deleteFeeItem}>
            <input type="hidden" name="id" value={item.id} />
            <button
              className="rd-admin-button"
              data-confirm={`Remove ${item.name}? Students stop seeing it.`}
            >
              Remove
            </button>
          </ActionForm>
        </div>
      ))}
      <ActionForm action={saveFeeItem} reset>
        <input type="hidden" name="id" value="" />
        <input
          name="name"
          maxLength={80}
          placeholder="New cost"
          aria-label="New cost name"
        />
        <input
          name="cost"
          type="number"
          min={0}
          step={1}
          placeholder="Taka"
          aria-label="New cost in taka"
        />
        <button className="rd-admin-button rd-admin-button--solid">Add</button>
      </ActionForm>

      <h2>Emails</h2>
      <p>
        {failedEmailCount
          ? `${failedEmailCount} student${failedEmailCount !== 1 ? "s" : ""} never received their confirmation email. Send them now.`
          : "All confirmation emails have been sent."}
      </p>
      {!!failedEmailCount && (
        <ActionForm action={retryEmails} className="rd-admin-inline">
          <button
            className="rd-admin-button rd-admin-button--solid"
            data-confirm={`Send confirmation emails to ${failedEmailCount} student${failedEmailCount !== 1 ? "s" : ""}?`}
          >
            Retry {failedEmailCount} failed email{failedEmailCount !== 1 ? "s" : ""}
          </button>
        </ActionForm>
      )}

      <h2>Items</h2>
      <p>
        Prices for the extras on the join page. A price change applies to new
        orders only. Turn an item off to stop selling it. Orders already placed
        keep the price they were made at. A new picture replaces the old one on
        the join page. {IMAGE_HINT}
      </p>
      {products.map((product) => (
        <ActionForm key={product.id} action={saveProduct}>
          <input type="hidden" name="id" value={product.id} />
          <input
            name="name"
            defaultValue={product.name}
            maxLength={60}
            aria-label="Item name"
          />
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
          <input
            name="image"
            type="file"
            accept={IMAGE_ACCEPT}
            aria-label={`${product.name} picture`}
          />
          {product.image_url && (
            <ImageViewer
              src={product.image_url}
              alt={`${product.name} picture`}
              title={product.name}
            >
              Current picture
            </ImageViewer>
          )}
          <button className="rd-admin-button">Save</button>
        </ActionForm>
      ))}
    </>
  );
}
