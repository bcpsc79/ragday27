"use client";

import { useActionState, useState } from "react";
import {
  MozButton,
  MozInputText,
  MozMessageBar,
} from "@/components/acorn/acorn";
import { DigitBoxes } from "@/components/join/digit-boxes";
import { login } from "@/app/student/actions";

export function StudentLoginForm({ expired, next }: { expired: boolean; next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  const [id, setId] = useState("");
  // Held here: React empties a form's own fields after each try.
  const [roll, setRoll] = useState("");
  const [phone, setPhone] = useState("");

  return (
    <form className="rd-admin-form rd-admin-form--yellow" action={action}>
      <fieldset disabled={pending}>
        <MozInputText
          label="Roll number"
          name="roll"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          required
          value={roll}
          onChange={(e) => setRoll(e.target.value)}
        />
        <DigitBoxes
          label="ID number"
          name="id_first_digit"
          value={id}
          onChange={setId}
        />
        <input type="hidden" name="student_id" value={id} />
        <input type="hidden" name="next" value={next ?? ""} />
        {state?.needPhone && (
          <MozInputText
            label="Phone number you registered with"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        )}
        <MozButton type="submit" disabled={pending}>
          {pending ? "Checking" : next === "gallery" ? "Open the gallery" : "Open my page"}
        </MozButton>
        {expired && !state && (
          <MozMessageBar heading="That link has expired">
            Links from the email work for 30 days. Use your roll number and ID
            number instead.
          </MozMessageBar>
        )}
        {state && (
          <MozMessageBar heading="Could not sign you in">
            {state.error}
          </MozMessageBar>
        )}
      </fieldset>
    </form>
  );
}
