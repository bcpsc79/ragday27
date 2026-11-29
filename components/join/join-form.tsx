"use client";

import { ChangeEvent, FormEvent, ReactNode, useEffect, useState } from "react";
import {
  MozButton,
  MozCheckbox,
  MozInputText,
  MozMessageBar,
  MozSelect,
  MozVisualPicker,
} from "@/components/acorn/acorn";
import { Spinner } from "@/components/spinner";
import { taka } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import { form } from "./content";

const EMPTY = {
  name: "",
  nickname: "",
  section: "",
  roll: "",
  phone: "",
  email: "",
  size: "",
  sender: "",
  trx: "",
  payTo: "",
};

type Payment = { fee: number; bkash_number: string; bkash_method: string };

type Collector = { id: string; full_name: string };

type JoinValues = typeof EMPTY;
type Field = keyof JoinValues | "consent";

const EMAIL = /^[^@\s]+@[^.@\s]+(\.[^.@\s]+)+$/;
const PHONE = /^(\+?880|0)1[3-9]\d{8}$/;
const BKASH = /^01[3-9]\d{8}$/;

const digits = (value: string) => value.replace(/[\s-]/g, "");
const senderNumber = (value: string) => digits(value).replace(/^\+?88/, "");

function validate(v: JoinValues, consent: boolean, cash: boolean) {
  const errors: Partial<Record<Field, string>> = {};
  if (!v.name.trim()) errors.name = form.who.name.error;
  if (!v.section.trim()) errors.section = form.who.section.error;
  if (!/^\d+$/.test(v.roll.trim())) errors.roll = form.who.roll.error;
  if (!PHONE.test(digits(v.phone))) {
    errors.phone = form.contact.phone.error;
  }
  if (!EMAIL.test(v.email.trim())) {
    errors.email = form.contact.email.error;
  }
  if (!v.size) errors.size = form.shirt.error;
  if (cash) {
    if (!v.payTo) errors.payTo = form.payment.cash.to.error;
  } else {
    if (!BKASH.test(senderNumber(v.sender))) {
      errors.sender = form.payment.sender.error;
    }
    const trx = v.trx.trim();
    if (trx && (trx.length < 4 || trx.length > 40)) {
      errors.trx = form.payment.trx.error;
    }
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
  const [consent, setConsent] = useState(false);
  const [cash, setCash] = useState(false);
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [payment, setPayment] = useState<Payment>();
  // Empty until the details arrive or turn out to be missing.
  const [paymentNote, setPaymentNote] = useState<string>();
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string }>();

  // Nobody can register without paying, so the button waits for these details.
  useEffect(() => {
    // Cash is offered only when there is someone to pick.
    createClient()
      .rpc("cash_collectors")
      .then(({ data }) => setCollectors((data as Collector[] | null) ?? []));
    createClient()
      .from("settings")
      .select("fee, bkash_number, bkash_method")
      .single()
      .then(({ data }) => {
        if (data?.fee && data.bkash_number) setPayment(data as Payment);
        else {
          const { closed, unavailable } = form.payment;
          setPaymentNote(data ? closed : unavailable);
        }
      });
  }, []);

  const set = (field: keyof JoinValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setOutcome(undefined);
  };

  const payee = collectors.find((c) => c.id === values.payTo)?.full_name;

  const text = (field: keyof JoinValues) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(field, e.target.value),
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!payment) return;
    const found = validate(values, consent, cash);
    setErrors(found);
    setOutcome(undefined);
    const [first] = Object.keys(found);
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setSending(true);
    const { error } = await createClient()
      .from("registrations")
      .insert({
        full_name: values.name.trim(),
        nickname: values.nickname.trim() || null,
        section: values.section.trim(),
        roll: values.roll.trim(),
        phone: digits(values.phone),
        email: values.email.trim(),
        shirt_size: values.size,
        ...(cash
          ? { payment_method: "cash", pay_to: values.payTo }
          : {
              bkash_number: senderNumber(values.sender),
              payment_ref: values.trx.trim() || null,
            }),
      });
    setSending(false);

    if (!error) {
      setValues(EMPTY);
      setConsent(false);
      setCash(false);
      setOutcome({
        ok: true,
        text: cash
          ? form.sent.cash(taka(payment.fee), payee!)
          : form.sent.text,
      });
      return;
    }
    const { failed } = form;
    setOutcome({
      ok: false,
      text: error.message.includes("registrations_student")
        ? failed.duplicate
        : error.message.includes("registrations_payment_ref")
          ? failed.transaction
          : failed.other,
    });
  };

  const { who, contact, shirt } = form;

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
          <MozInputText
            {...text("nickname")}
            label={who.nickname.label}
            description={who.nickname.description}
            maxLength={20}
          />
          <MozInputText
            {...text("section")}
            label={who.section.label}
            maxLength={20}
            required
          />
          <MozInputText
            {...text("roll")}
            label={who.roll.label}
            inputMode="numeric"
            maxLength={6}
            required
          />
        </div>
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

      <Panel color="yellow" title={shirt.title}>
        <MozVisualPicker
          legend={shirt.title}
          name="size"
          items={shirt.sizes.map((size) => ({ value: size, label: size }))}
          value={values.size}
          onChange={(value) => set("size", value)}
          error={errors.size}
        />
      </Panel>

      <Panel color="red" title={form.payment.title}>
        <p className="rd-join-form__note" aria-live="polite">
          {!payment
            ? (paymentNote ?? (
                <Spinner
                  label={form.payment.loading}
                  className="scaling-squares-spinner--page"
                />
              ))
            : cash
              ? form.payment.cash.steps(taka(payment.fee), payee)
              : form.payment.steps(
                  taka(payment.fee),
                  payment.bkash_method,
                  payment.bkash_number,
                )}
        </p>
        {payment && !cash && (
          <div className="rd-join-fields">
            <MozInputText
              {...text("sender")}
              type="tel"
              inputMode="numeric"
              label={form.payment.sender.label}
              description={form.payment.sender.description}
              required
            />
            <MozInputText
              {...text("trx")}
              label={form.payment.trx.label}
              description={form.payment.trx.description}
              maxLength={40}
            />
          </div>
        )}
        {payment && collectors.length > 0 && (
          <MozCheckbox
            name="cash"
            checked={cash}
            onChange={(e) => {
              setCash(e.target.checked);
              setErrors((c) => ({
                ...c,
                sender: undefined,
                trx: undefined,
                payTo: undefined,
              }));
              setOutcome(undefined);
            }}
          >
            {form.payment.cash.choice}
          </MozCheckbox>
        )}
        {payment && cash && (
          <MozSelect
            name="payTo"
            label={form.payment.cash.to.label}
            value={values.payTo}
            error={errors.payTo}
            onChange={(e) => set("payTo", e.target.value)}
            options={[
              { value: "", label: form.payment.cash.to.choose },
              ...collectors.map((c) => ({ value: c.id, label: c.full_name })),
            ]}
            required
          />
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
