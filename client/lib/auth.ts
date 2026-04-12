import { AuthTokenResponse } from "@shared/api";

const ACCESS_TOKEN_KEY = "scanfit_access_token";
const REFRESH_TOKEN_KEY = "scanfit_refresh_token";
const LEGACY_ACCESS_TOKEN_KEY = "access_token";

type TokenStoreMode = "local" | "session";

const getStorage = (mode: TokenStoreMode) =>
  mode === "session" ? window.sessionStorage : window.localStorage;

export const tokenStore = {
  saveTokens(tokens: AuthTokenResponse, remember = true) {
    const mode: TokenStoreMode = remember ? "local" : "session";
    const storage = getStorage(mode);
    const otherStorage = getStorage(mode === "local" ? "session" : "local");

    otherStorage.removeItem(ACCESS_TOKEN_KEY);
    otherStorage.removeItem(REFRESH_TOKEN_KEY);

    storage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
    if (tokens.refresh_token) {
      storage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
    }
  },

  getAccessToken(): string | null {
    return (
      window.localStorage.getItem(ACCESS_TOKEN_KEY) ||
      window.sessionStorage.getItem(ACCESS_TOKEN_KEY) ||
      window.localStorage.getItem(LEGACY_ACCESS_TOKEN_KEY) ||
      window.sessionStorage.getItem(LEGACY_ACCESS_TOKEN_KEY)
    );
  },

  getRefreshToken(): string | null {
    return (
      window.localStorage.getItem(REFRESH_TOKEN_KEY) ||
      window.sessionStorage.getItem(REFRESH_TOKEN_KEY)
    );
  },

  clear() {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
    window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    window.sessionStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  },
};

export const hasAuthSession = () => Boolean(tokenStore.getAccessToken());
