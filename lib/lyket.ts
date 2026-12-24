// The heart on a photo is a Lyket like button (lyket.dev), called straight from
// the browser so visitors can like without logging in. The public key is made
// for that; the private key is never used here.

const API = "https://api.lyket.dev/v1/like-buttons/ragday27-gallery";

export type Likes = { total: number; liked: boolean };

/** A random id kept on the device, so one person counts once. */
function session() {
  try {
    let id = localStorage.getItem("lyket-session");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("lyket-session", id);
    }
    return id;
  } catch {
    return ""; // Storage is blocked; Lyket falls back to the address.
  }
}

/** Reads a photo's likes, or with `press` adds or removes this person's. */
export async function likes(key: string, id: string, press = false): Promise<Likes> {
  const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
  const who = session();
  if (who) headers["X-Session-Id"] = who;
  const response = await fetch(`${API}/${id}${press ? "/press" : ""}`, {
    method: press ? "PUT" : "GET",
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Lyket ${response.status}`);
  const { data } = await response.json();
  return { total: data.attributes.total_likes, liked: data.attributes.user_has_liked };
}
