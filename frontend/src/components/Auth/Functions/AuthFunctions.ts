import { decodeToken } from "../../Home/Functions/HomeFunctions";
import { API_URL } from "../../../api/apiUrl";

export function requestPasswordRefresh(
  refreshToken: string,
): Promise<Response> {
  return fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    credentials: "omit",
  });
}

export async function requestPasswordLogout(
  refreshToken: string,
): Promise<void> {
  const response = await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    credentials: "omit",
  });

  if (response.status !== 204) {
    throw new Error(`Password logout failed (${response.status}).`);
  }
}

export async function getRefreshedPair(refreshToken: string) {
  const response = await requestPasswordRefresh(refreshToken);

  if (response.status === 401) return null;

  if (!response.ok) {
    throw new Error(`Password refresh failed (${response.status}).`);
  }

  const data = await response.json();
  if (
    typeof data?.token !== "string" ||
    data.token.trim() === "" ||
    typeof data?.refreshToken !== "string" ||
    data.refreshToken.trim() === ""
  ) {
    throw new Error("The server returned an incomplete token pair.");
  }

  return {
    token: data.token as string,
    refreshToken: data.refreshToken as string,
  };
}

export const PASSWORD_SESSION_CHANGED = "civiclens:password-session-changed";
export function savePasswordTokenPair(token: string, refreshToken: string) {
  localStorage.setItem("token", token);
  localStorage.setItem("refreshToken", refreshToken);
  window.dispatchEvent(new Event(PASSWORD_SESSION_CHANGED));
}

async function refreshStoredPasswordPair(refreshToken: string) {
  const pair = await getRefreshedPair(refreshToken);

  if (localStorage.getItem("refreshToken") !== refreshToken) {
    return "sessionChanged";
  }

  if (!pair) {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    window.dispatchEvent(new Event(PASSWORD_SESSION_CHANGED));
    return "signedOut";
  }

  savePasswordTokenPair(pair.token, pair.refreshToken);
  return "refreshed";
}

let pendingRefresh: {
  token: string;
  promise: ReturnType<typeof refreshStoredPasswordPair>;
} | null = null;

export function refreshPasswordSession() {
  const token = localStorage.getItem("refreshToken");
  if (!token) return Promise.resolve("signedOut" as const);

  if (pendingRefresh?.token === token) {
    return pendingRefresh.promise;
  }

  async function refreshUnderLock(expectedToken: string) {
    const status = await navigator.locks.request(
      "civiclens-password-refresh",
      async () => {
        const storedToken = localStorage.getItem("refreshToken");

        if (!storedToken) return "signedOut" as const;
        if (storedToken !== expectedToken) return "sessionChanged" as const;

        return refreshStoredPasswordPair(expectedToken);
      },
    );

    return status;
  }

  const promise = refreshUnderLock(token).finally(() => {
    if (pendingRefresh?.promise === promise) {
      pendingRefresh = null;
    }
  });

  pendingRefresh = { token, promise };
  return promise;
}

function isSamePasswordSession(originalToken: string, currentToken: string) {
  if (originalToken === currentToken) return true;

  try {
    const originalSid = decodeToken(originalToken)?.sid;
    const currentSid = decodeToken(currentToken)?.sid;

    return (
      typeof originalSid === "string" &&
      originalSid.length > 0 &&
      originalSid === currentSid
    );
  } catch {
    return false;
  }
}

export function clearPasswordSessionAfterReset(originalToken: string) {
  const currentToken = localStorage.getItem("token");
  if (!currentToken || !isSamePasswordSession(originalToken, currentToken)) {
    return;
  }

  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  window.dispatchEvent(new Event(PASSWORD_SESSION_CHANGED));
}

export async function fetchWithPasswordRefresh(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(options.headers);
  const originalToken = headers
    .get("Authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!originalToken) return fetch(url, options);

  const sentToken = localStorage.getItem("token");
  if (!sentToken || !isSamePasswordSession(originalToken, sentToken)) {
    throw new Error("Your sign-in changed. Please try the action again.");
  }

  headers.set("Authorization", `Bearer ${sentToken}`);
  const response = await fetch(url, { ...options, headers });
  if (response.status !== 401) return response;

  options.signal?.throwIfAborted();

  if (localStorage.getItem("token") === sentToken) {
    await refreshPasswordSession();
  }

  const freshToken = localStorage.getItem("token");
  if (
    !freshToken ||
    freshToken === sentToken ||
    !isSamePasswordSession(sentToken, freshToken)
  ) {
    return response;
  }

  headers.set("Authorization", `Bearer ${freshToken}`);
  return fetch(url, { ...options, headers });
}

export function logoutPasswordSession(accessToken: string) {
  return navigator.locks.request("civiclens-password-refresh", async () => {
    const currentToken = localStorage.getItem("token");
    if (!currentToken || !isSamePasswordSession(accessToken, currentToken)) {
      return false;
    }

    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      await requestPasswordLogout(refreshToken);
    }

    if (localStorage.getItem("token") !== currentToken) return false;

    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    window.dispatchEvent(new Event(PASSWORD_SESSION_CHANGED));
    return true;
  });
}
