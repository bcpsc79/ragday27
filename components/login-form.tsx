"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  MozButton,
  MozInputText,
  MozMessageBar,
} from "@/components/acorn/acorn";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError(error.message);
      setIsLoading(false);
      return;
    }
    router.push("/admin");
    router.refresh();
  };

  return (
    <form className="rd-admin-form rd-admin-form--yellow" onSubmit={handleLogin}>
      <fieldset disabled={isLoading}>
        <MozInputText
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <MozInputText
          label="Password"
          description="Forgotten it? Ask an admin to set a new one."
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <MozButton type="submit">
          {isLoading ? "Signing in" : "Sign in"}
        </MozButton>
      </fieldset>
      {error && (
        <MozMessageBar heading="Not signed in.">{error}</MozMessageBar>
      )}
    </form>
  );
}
