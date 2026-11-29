"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  MozButton,
  MozInputText,
  MozMessageBar,
} from "@/components/acorn/acorn";
import { createClient } from "@/lib/supabase/client";

export function UpdatePasswordForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setError(error.message);
      setIsLoading(false);
      return;
    }
    router.push("/admin");
  };

  return (
    <form className="rd-admin-form" onSubmit={save}>
      <fieldset disabled={isLoading}>
        <MozInputText
          label="New password"
          description="8 characters or more."
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <MozButton type="submit">
          {isLoading ? "Saving" : "Save password"}
        </MozButton>
      </fieldset>
      {error && <MozMessageBar heading="Not saved.">{error}</MozMessageBar>}
    </form>
  );
}
