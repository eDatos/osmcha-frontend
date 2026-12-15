import { fetchUserDetails } from "../../network/auth.ts";
import { useAuthStore } from "../../stores/authStore.ts";
import { completeOAuthLogin } from "../auth.ts";

const GUARD = "osmcha.reauth";

const json = (status, body) => new Response(JSON.stringify(body), { status });
const stubFetch = (response) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

describe("re-login guard", () => {
  beforeEach(() => sessionStorage.setItem(GUARD, "1"));
  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
    useAuthStore.getState().clearAuth();
  });

  it("survives a login, so a fresh token that is also rejected does not bounce again", async () => {
    stubFetch(json(200, { token: "fresh" }));
    await completeOAuthLogin("code");
    expect(sessionStorage.getItem(GUARD)).toBe("1");

    stubFetch(json(401, { detail: "Invalid token." }));
    await expect(fetchUserDetails()).rejects.toThrow("Invalid token.");
    expect(fetch).toHaveBeenCalledTimes(1); // no POST /social-auth/
    expect(useAuthStore.getState().token).toBeFalsy();
  });

  it("is re-armed once the backend accepts the token", async () => {
    useAuthStore.getState().setToken("good");
    stubFetch(json(200, { username: "test" }));
    await fetchUserDetails();
    expect(sessionStorage.getItem(GUARD)).toBeNull();
  });
});
