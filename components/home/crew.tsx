import { createClient } from "@/lib/supabase/server";
import { spotlight, type Person } from "./content";
import { Spotlight } from "./spotlight";

type Member = { name: string; photo: string | null };

/**
 * One card for every account that is switched on. The placeholder cards stay
 * while the list is empty or can't be read.
 */
export async function Crew() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_crew");
  if (error) console.error("Crew list failed", error.message);
  const members = (data ?? []) as Member[];
  const people: Person[] = members.map(({ name, photo }) => ({
    role: spotlight.memberRole,
    name,
    image: photo,
    alt: `Photo of ${name}`,
  }));

  return <Spotlight people={people.length ? people : spotlight.people} />;
}
