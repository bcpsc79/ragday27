"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  MozButton,
  MozInputText,
  MozMessageBar,
} from "@/components/acorn/acorn";
import { changeMyPassword } from "@/app/admin/actions";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(changeMyPassword, undefined);

  useEffect(() => {
    if (state?.ok) router.push("/admin");
  }, [state, router]);

  return (
    <form className="rd-admin-form" action={action}>
      <fieldset disabled={pending}>
        <MozInputText
          label="New password"
          description="8 characters or more."
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <MozButton type="submit">
          {pending ? "Saving" : "Save password"}
        </MozButton>
      </fieldset>
      {state && !state.ok && (
        <MozMessageBar heading="Not saved.">{state.message}</MozMessageBar>
      )}
    </form>
  );
}
