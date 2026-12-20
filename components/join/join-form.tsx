"use client";

import {
  ChangeEvent,
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useState,
} from "react";
import { type JoinResult, register } from "@/app/join/actions";
import {
  MozButton,
  MozCheckbox,
  MozInputText,
  MozMessageBar,
  MozVisualPicker,
} from "@/components/acorn/acorn";
import { Spinner } from "@/components/spinner";
import { taka } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import { form } from "./content";
import { DigitBoxes } from "./digit-boxes";
import {
  Compulsory,
  feeFor,
  WhiteShirt,
  type Cart,
  Extras,
  type Gender,
  type Line,
  missingSize,
  orderItems,
  type Pricing,
  toProducts,
  totals,
} from "./order";

const EMPTY = {
  name: "",
  id: "",
  section: "",
  roll: "",
  phone: "",
  email: "",
  sender: "",
  trx: "",
};

type Payment = { bkash_number: string; bkash_method: string };

type JoinValues = typeof EMPTY;
type Field = keyof JoinValues | "consent" | "gender" | "whiteSize" | "extras";

const EMAIL = /^[^@\s]+@[^.@\s]+(\.[^.@\s]+)+$/;
const PHONE = /^(\+?880|0)1[3-9]\d{8}$/;
const BKASH = /^01[3-9]\d{8}$/;

const digits = (value: string) => value.replace(/[\s-]/g, "");
const senderNumber = (value: string) => digits(value).replace(/^\+?88/, "");

function validate(
  v: JoinValues,
  consent: boolean,
  gender: Gender,
  whiteSize: string,
  cart: Cart,
  pricing: Pricing,
) {
  const errors: Partial<Record<Field, string>> = {};
  if (!v.name.trim()) errors.name = form.who.name.error;
  if (!/^\d{6}$/.test(v.id)) errors.id = form.who.id.error;
  if (!v.section.trim()) errors.section = form.who.section.error;
  if (!/^\d+$/.test(v.roll.trim())) errors.roll = form.who.roll.error;
  if (!PHONE.test(digits(v.phone))) {
    errors.phone = form.contact.phone.error;
  }
  if (!EMAIL.test(v.email.trim())) {
    errors.email = form.contact.email.error;
  }
  if (!gender) errors.gender = form.gender.error;
  if (missingSize(pricing, gender, cart)) errors.extras = form.order.extras.sizeError;
  if (gender === "girl" && !whiteSize) errors.whiteSize = form.shirt.error;
  if (!BKASH.test(senderNumber(v.sender))) {
    errors.sender = form.payment.sender.error;
  }
  const trx = v.trx.trim();
  if (trx && (trx.length < 4 || trx.length > 40)) {
    errors.trx = form.payment.trx.error;
  }
  if (!consent) errors.consent = form.consent.error;
  return errors;
}

function Panel({
  color,
  title,
  children,
}: {
  color: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={`rd-join-panel rd-join-panel--${color}`}>
      <h3 className="rd-join-panel__title">{title}</h3>
      {children}
    </section>
  );
}

export function JoinForm() {
  const [values, setValues] = useState(EMPTY);
  const [gender, setGender] = useState<Gender>("");
  const [cart, setCart] = useState<Cart>({});
  const [whiteSize, setWhiteSize] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [payment, setPayment] = useState<Payment>();
  // Prices come from the database. Nothing is sold until they have loaded.
  const [pricing, setPricing] = useState<Pricing>();
  // Empty until the details arrive or turn out to be missing.
  const [paymentNote, setPaymentNote] = useState<string>();
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string }>();

  // Prices and the payment details, straight from the database. The server
  // works out the total again on submit, so these only show the student a number.
  const loadPrices = useCallback(async () => {
    const supabase = createClient();
    const [settings, products, items] = await Promise.all([
      supabase
        .from("settings")
        .select("fee, students, white_shirt_price, bkash_number, bkash_method")
        .single(),
      supabase
        .from("products")
        .select("id, name, price, for_boys, for_girls, sized, styles, image_url")
        .eq("active", true)
        .order("sort"),
      supabase.from("fee_items").select("id, name, cost").order("sort"),
    ]);
    const s = settings.data;
    if (!s || products.error || items.error) return false;
    setPricing({
      fee: s.fee,
      whiteShirt: s.white_shirt_price,
      students: s.students,
      feeItems: items.data,
      products: toProducts(products.data),
    });
    if (s.fee > 0 && s.bkash_number) {
      setPayment({ bkash_number: s.bkash_number, bkash_method: s.bkash_method });
      setPaymentNote(undefined);
    } else {
      setPaymentNote(form.payment.closed);
    }
    return true;
  }, []);

  // Nobody can register without paying, so the button waits for these details.
  useEffect(() => {
    loadPrices().then((ok) => {
      if (!ok) setPaymentNote(form.payment.unavailable);
    });
  }, [loadPrices]);

  const set = (field: keyof JoinValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setOutcome(undefined);
  };

  const { total } = pricing
    ? totals(pricing, gender, cart)
    : { total: 0 };
  // The student absorbs the 1.85% cashout charge.
  // Round up to the nearest 5 taka so the amount is easy to type.
  const bkashTotal = Math.ceil((total * 1.0185) / 5) * 5;

  const chooseGender = (value: string) => {
    setGender(value as Gender);
    // The plain T-shirt is for boys only.
    if (value === "girl") setCart((c) => ({ ...c, plain: undefined }));
    setErrors((e) => ({ ...e, gender: undefined }));
    setOutcome(undefined);
  };

  const setLine = (id: string, line: Line) => {
    setCart((c) => ({ ...c, [id]: line }));
    setErrors((e) => ({ ...e, extras: undefined }));
    setOutcome(undefined);
  };

  const text = (field: keyof JoinValues) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(field, e.target.value),
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!payment || !pricing) return;
    // Browser autofill can fill a box without telling React. Read what is
    // really in the boxes so a filled form is never judged empty.
    const typed = new FormData(e.currentTarget);
    const filled = { ...values };
    for (const field of Object.keys(filled) as (keyof JoinValues)[]) {
      // The ID boxes hold one digit each, so the form value is not the ID.
      if (field === "id") continue;
      const real = typed.get(field);
      if (typeof real === "string" && real !== filled[field]) {
        filled[field] = real;
      }
    }
    setValues(filled);
    const found = validate(filled, consent, gender, whiteSize, cart, pricing);
    setErrors(found);
    setOutcome(undefined);
    if (Object.keys(found).length) {
      // Wait for the messages to appear, then bring the first one into view.
      // Some, like a missing size, sit far from the button.
      const formEl = e.currentTarget;
      requestAnimationFrame(() => {
        const message = formEl.querySelector<HTMLElement>(
          ".moz-error, .rd-join-error",
        );
        if (!message) return;
        message.scrollIntoView({ block: "center", behavior: "smooth" });
        formEl
          .querySelector<HTMLElement>(
            `[name="${Object.keys(found)[0]}"]:not([type=checkbox])`,
          )
          ?.focus({ preventScroll: true });
      });
      return;
    }

    setSending(true);
    const result = await register({
      full_name: filled.name,
      section: filled.section,
      roll: filled.roll,
      student_id: filled.id,
      gender,
      phone: digits(filled.phone),
      email: filled.email,
      white_shirt_size: gender === "girl" ? whiteSize : "",
      items: orderItems(pricing, gender, cart),
      expected: total,
      bkash_number: senderNumber(filled.sender),
      payment_ref: filled.trx,
      // The request itself failed, for example with no connection.
    }).catch((): JoinResult => "failed");
    setSending(false);

    if (result === "saved") {
      setValues(EMPTY);
      setGender("");
      setCart({});
      setWhiteSize("");
      setConsent(false);
      setOutcome({
        ok: true,
        text: form.sent.text,
      });
      return;
    }
    const { failed } = form;
    if (typeof result === "object") {
      // The server's number wins. Load the new prices so the page agrees.
      await loadPrices();
      setOutcome({ ok: false, text: failed.changed(taka(result.changed)) });
      return;
    }
    setOutcome({
      ok: false,
      text: result === "failed" ? failed.other : failed[result],
    });
  };

  const { who, contact } = form;

  return (
    <form className="rd-join-form" noValidate onSubmit={submit}>
      <p className="rd-join-form__note">{form.note}</p>

      <Panel color="blue" title={who.title}>
        <div className="rd-join-fields">
          <MozInputText
            {...text("name")}
            label={who.name.label}
            autoComplete="name"
            required
          />
          <DigitBoxes
            name="id"
            label={who.id.label}
            description={who.id.description}
            value={values.id}
            onChange={(value) => set("id", value)}
            error={errors.id}
          />
          <MozInputText
            {...text("section")}
            label={who.section.label}
            autoComplete="off"
            maxLength={20}
            required
          />
          <MozInputText
            {...text("roll")}
            label={who.roll.label}
            autoComplete="off"
            inputMode="numeric"
            maxLength={6}
            required
          />
        </div>
        <MozVisualPicker
          legend={form.gender.label}
          name="gender"
          center
          items={form.gender.options}
          value={gender}
          onChange={chooseGender}
          error={errors.gender}
        />
      </Panel>

      <Panel color="green" title={contact.title}>
        <div className="rd-join-fields">
          <MozInputText
            {...text("phone")}
            type="tel"
            label={contact.phone.label}
            description={contact.phone.description}
            autoComplete="tel"
            required
          />
          <MozInputText
            {...text("email")}
            type="email"
            label={contact.email.label}
            description={contact.email.description}
            autoComplete="email"
            required
          />
        </div>
      </Panel>

      <div className="rd-join-flow">
        {gender && pricing && (
          <>
            <details className="rd-join-panel rd-join-panel--yellow rd-fold">
              <summary>
                <h3 className="rd-join-panel__title">
                  {form.order.compulsory.title}
                </h3>
                <strong>{taka(feeFor(pricing))}</strong>
                <svg
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  aria-hidden="true"
                >
                  <path
                    d="M3 6l5 5 5-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </summary>
              <Compulsory pricing={pricing} />
            </details>

            {gender === "girl" && (
              <Panel
                color="blue"
                title={`${form.order.compulsory.shirt.name}, ${taka(pricing.whiteShirt)}`}
              >
                <WhiteShirt
                  value={whiteSize}
                  onChange={(size) => {
                    setWhiteSize(size);
                    setErrors((e) => ({ ...e, whiteSize: undefined }));
                  }}
                  error={errors.whiteSize}
                />
              </Panel>
            )}

            <Panel color="green" title={form.order.extras.title}>
              <Extras
                pricing={pricing}
                gender={gender}
                cart={cart}
                onChange={setLine}
                error={errors.extras}
              />
            </Panel>
          </>
        )}
      </div>

      <Panel color="red" title={form.payment.title}>
        <p className="rd-join-form__note" aria-live="polite">
          {!payment
            ? (paymentNote ?? (
                <Spinner
                  label={form.payment.loading}
                  className="scaling-squares-spinner--page"
                />
              ))
            : (() => {
                const s = form.payment.steps(
                  payment.bkash_method,
                  payment.bkash_number,
                );
                return (
                  <>
                    {s.prefix}{" "}
                    <strong className="rd-bkash-amount">
                      {taka(bkashTotal)}
                    </strong>{" "}
                    {s.suffix}
                  </>
                );
              })()}
        </p>
        {payment && (
          <div className="rd-join-fields">
            <MozInputText
              {...text("sender")}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              label={form.payment.sender.label}
              description={form.payment.sender.description}
              required
            />
            <MozInputText
              {...text("trx")}
              label={form.payment.trx.label}
              description={form.payment.trx.description}
              autoComplete="off"
              maxLength={40}
            />
          </div>
        )}
      </Panel>

      <div className="rd-join-form__finish">
        <MozCheckbox
          name="consent"
          checked={consent}
          error={errors.consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setErrors((current) => ({ ...current, consent: undefined }));
            setOutcome(undefined);
          }}
        >
          {form.consent.text}{" "}
          <a href={form.consent.link.href}>{form.consent.link.label}</a>.
        </MozCheckbox>
        <MozButton type="submit" disabled={sending || !payment}>
          {sending ? form.sending : form.button}
        </MozButton>
        {outcome && (
          <MozMessageBar
            success={outcome.ok}
            heading={outcome.ok ? form.sent.heading : form.failed.heading}
          >
            {outcome.text}
          </MozMessageBar>
        )}
      </div>
    </form>
  );
}
