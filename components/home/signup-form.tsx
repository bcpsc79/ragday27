"use client";

import { FormEvent, useState } from "react";
import { footer, signup } from "./content";
import { countries } from "./countries";

const EMAIL = /^[^@]+@[^.@]+(\.[^.@]+)+$/;
const SIGNUP_LANGUAGES = ["en", "de", "es", "fr", "pl", "pt-BR"];

export function SignupForm({ title, id }: { title: string; id: number }) {
  const [expanded, setExpanded] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [failed, setFailed] = useState(false);

  const hidden = (show: boolean, base: string) =>
    show ? base : `${base} ${base}--hidden`;
  const field = hidden(expanded, "rd-newsletter-signup__field");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const badEmail = !EMAIL.test(String(data.get("email") ?? "").trim());
    const noConsent = !data.get("privacy");
    setExpanded(true);
    setEmailError(badEmail);
    setConsentError(noConsent);
    setFailed(!badEmail && !noConsent);
  };

  return (
    <div
      className="rd-newsletter-signup rd-newsletter-signup__container"
      data-signup-id={id}
      data-layout="expand_on_focus"
      data-current-language="en"
    >
      <div
        className={hidden(failed, "rd-newsletter-signup__error-message")}
        role="status"
      >
        {signup.failed}
      </div>
      <form className="rd-newsletter-signup__form" noValidate onSubmit={submit}>
        <div className="rd-newsletter-signup__cta-wrapper">
          <p className="rd-newsletter-signup__cta-header">{title}</p>
        </div>
        <div className="rd-newsletter-signup__form-grid">
          <div className="rd-newsletter-signup__fieldset">
            <div className="rd-newsletter-signup__field">
              <input
                className="rd-newsletter-signup__input"
                type="email"
                name="email"
                placeholder="Email"
                aria-label="Email"
                required
                onFocus={() => setExpanded(true)}
                onChange={() => setEmailError(false)}
              />
              <div
                className={`${hidden(emailError, "rd-newsletter-signup__field-error")} rd-email-error-message`}
              >
                {signup.emailError}
              </div>
            </div>
            <div className={field}>
              <select
                className="rd-newsletter-signup__input"
                name="country"
                aria-label="Country"
                defaultValue=""
              >
                <option value="" disabled>
                  Your country
                </option>
                {countries.map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className={field}>
              <select
                className="rd-newsletter-signup__input"
                name="language"
                aria-label="Language"
                defaultValue="en"
              >
                {footer.languages
                  .filter(([value]) => SIGNUP_LANGUAGES.includes(value))
                  .map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
              </select>
            </div>
            <div className={field}>
              <label>
                <input
                  type="checkbox"
                  name="privacy"
                  onChange={() => setConsentError(false)}
                />
                <span>
                  {signup.consent}{" "}
                  <a
                    href={signup.privacy.href}
                    className="rd-newsletter-signup__link"
                  >
                    {signup.privacy.label}
                  </a>
                  .
                </span>
              </label>
              <div
                className={`${hidden(consentError, "rd-newsletter-signup__field-error")} rd-privacy-error-message`}
              >
                {signup.consentError}
              </div>
            </div>
          </div>
          <div className="rd-newsletter-signup__button-wrapper">
            <button
              type="submit"
              className="rd-newsletter-signup__button rd-btn-primary"
            >
              <span className="rd-btn-primary__roller">
                <span className="rd-btn-primary__rolltext">
                  <span className="rd-btn-primary__text">{signup.button}</span>
                  <span
                    className="rd-btn-primary__text rd-btn-primary__text--roll-in"
                    aria-hidden="true"
                  >
                    {signup.button}
                  </span>
                </span>
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
