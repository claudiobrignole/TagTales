import { auth } from "../firebase";

/** Authorization header with the current user's Firebase ID token, empty when signed out. */
export async function authHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch {
    return {};
  }
}

/** fetch() that adds the user's token. Use it for every /api call reserved to signed-in users or the admin. */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = { ...(init.headers as Record<string, string> | undefined), ...(await authHeaders()) };
  return fetch(input, { ...init, headers });
}
