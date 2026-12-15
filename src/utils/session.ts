import { API_URL } from "../config/index.ts";
import { useAuthStore } from "../stores/authStore.ts";

// EDATOS-5926: a token the backend no longer recognises must send the user back through the usual
// OSM -> CAS flow, instead of leaving the browser to answer the API's 401 with its own dialog.
const REAUTH_FLAG = "osmcha.reauth";

export function clearReauthGuard() {
  sessionStorage.removeItem(REAUTH_FLAG);
}

export async function handleUnauthorized() {
  const { token, clearAuth } = useAuthStore.getState();
  clearAuth();

  // Nothing was rejected (we had no token), or we already bounced once in this tab.
  if (!token || sessionStorage.getItem(REAUTH_FLAG)) return;
  sessionStorage.setItem(REAUTH_FLAG, "1");

  try {
    // Bare fetch, deliberately without the Authorization header: DRF authenticates before it
    // checks permissions, so the rejected token would 401 this endpoint too even though it is open.
    const res = await fetch(`${API_URL}/social-auth/`, { method: "POST" });
    const { auth_url } = (await res.json()) as { auth_url: string };
    window.location.assign(auth_url);
  } catch (e) {
    console.error("Could not start the OSM login flow:", e);
  }
}
