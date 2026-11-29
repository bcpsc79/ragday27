"use client";

import { ChangeEvent, FormEvent, ReactNode, useState } from "react";
import {
  MozButton,
  MozCheckbox,
  MozInputText,
  MozMessageBar,
  MozVisualPicker,
} from "@/components/acorn/acorn";
import { form } from "./content";

const EMPTY = {
  name: "",
  nickname: "",
  section: "",
  roll: "",
  phone: "",
  email: "",
  size: "",
};

type JoinValues = typeof EMPTY;
type Field = keyof JoinValues | "consent";

const EMAIL = /^[^@\s]+@[^.@\s]+(\.[^.@\s]+)+$/;
const PHONE = /^(\+?880|0)1[3-9]\d{8}$/;

function validate(v: JoinValues, consent: boolean) {
  const errors: Partial<Record<Field, string>> = {};
  if (!v.name.trim()) errors.name = form.who.name.error;
  if (!v.section.trim()) errors.section = form.who.section.error;
  if (!/^\d+$/.test(v.roll.trim())) errors.roll = form.who.roll.error;
  if (!PHONE.test(v.phone.replace(/[\s-]/g, ""))) {
    errors.phone = form.contact.phone.error;
  }
  if (v.email.trim() && !EMAIL.test(v.email.trim())) {
    errors.email = form.contact.email.error;
  }
  if (!v.size) errors.size = form.shirt.error;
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
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitted, setSubmitted] = useState(false);

  const set = (field: keyof JoinValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setSubmitted(false);
  };

  const text = (field: keyof JoinValues) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(field, e.target.value),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate(values, consent);
    setErrors(found);
    const [first] = Object.keys(found);
    setSubmitted(!first);
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    }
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

      <div className="rd-join-form__finish">
        <MozCheckbox
          name="consent"
          checked={consent}
          error={errors.consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setErrors((current) => ({ ...current, consent: undefined }));
            setSubmitted(false);
          }}
        >
          {form.consent.text}{" "}
          <a href={form.consent.link.href}>{form.consent.link.label}</a>.
        </MozCheckbox>
        <MozButton type="submit">{form.button}</MozButton>
        {submitted && (
          <MozMessageBar heading={form.failed.heading}>
            {form.failed.text}
          </MozMessageBar>
        )}
      </div>
    </form>
  );
}
