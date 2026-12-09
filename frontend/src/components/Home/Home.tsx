// Node modules
import { useState, useEffect } from "react";

// Types
import type { AuthStatus } from "./Navbar/Navbar";

// Custom modules
import Navbar from "./Navbar/Navbar";
import IssuesCards from "./IssuesCards/IssuesCards";
import PostIssue from "./PostIssue/PostIssue";
import { decodeToken } from "./Functions/HomeFunctions";
import { PASSWORD_SESSION_CHANGED } from "../Auth/Functions/AuthFunctions";
import { API_URL } from "../../api/apiUrl";
import "./Home.css";

export default function Home() {
  // Every time this state switches the cards displayed re-render
  const [renderPosts, setRenderPosts] = useState<boolean>(false);
  const [tokenExpired, setTokenExpired] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token"),
  );
  const [googleStatus, setGoogleStatus] = useState<AuthStatus>("checking");
  const [googleUserId, setGoogleUserId] = useState<number | null>(null);
  const [googleUserPhoto, setGoogleUserPhoto] = useState<string | null>(null);
  const [sessionCheckAttempt, setSessionCheckAttempt] = useState(0);

  function retryGoogleSession() {
    setGoogleStatus("checking");
    setSessionCheckAttempt((attempt) => attempt + 1);
  }

  useEffect(() => {
    function syncPasswordToken() {
      setToken(localStorage.getItem("token"));
    }

    function handleStorage(event: StorageEvent) {
      if (
        event.storageArea === localStorage &&
        (event.key === "token" || event.key === null)
      ) {
        syncPasswordToken();
      }
    }

    window.addEventListener(PASSWORD_SESSION_CHANGED, syncPasswordToken);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(PASSWORD_SESSION_CHANGED, syncPasswordToken);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // ! Before this, check if the token is trusted
  useEffect(() => {
    const jwtPayload = decodeToken(token);
    if (!jwtPayload) return;

    if (localStorage.getItem("refreshToken")) {
      setTokenExpired(false);
      return;
    }

    function expireSession() {
      if (localStorage.getItem("token") === token) {
        localStorage.removeItem("token");
      }

      setTokenExpired(true);
      setToken(null);
    }

    let tokenExpiration = jwtPayload.exp * 1000;
    let currentTimestamp = Date.now();
    const millisecondsUntilExpiry = tokenExpiration - currentTimestamp;

    if (millisecondsUntilExpiry <= 0) {
      expireSession();
      return;
    }

    setTokenExpired(false);

    const timeoutId = window.setTimeout(expireSession, millisecondsUntilExpiry);

    return () => window.clearTimeout(timeoutId);
  }, [token]);

  useEffect(() => {
    if (token) return;

    const controller = new AbortController();

    async function checkGoogleSession() {
      const api = API_URL;
      const options: RequestInit = {
        credentials: "include",
        signal: controller.signal,
      };

      try {
        let response = await fetch(`${api}/me`, options);

        if (response.status === 401) {
          const refresh = await fetch(`${api}/auth/google/refresh`, {
            ...options,
            method: "POST",
          });

          if (controller.signal.aborted) return;

          if (refresh.status === 401) {
            setGoogleStatus("signedOut");
            return;
          }

          if (refresh.status !== 204) {
            console.error("Google session refresh returned", refresh.status);
            setGoogleStatus("checkFailed");
            return;
          }

          response = await fetch(`${api}/me`, options);
        }

        if (controller.signal.aborted) return;

        if (response.status === 200) {
          const profile = await response.json();
          if (controller.signal.aborted) return;

          if (
            typeof profile.id !== "number" ||
            !Number.isInteger(profile.id) ||
            profile.id <= 0
          ) {
            setGoogleUserId(null);
            setGoogleStatus("checkFailed");
            return;
          }
          setGoogleUserId(profile.id);
          setGoogleStatus("signedIn");

          if (!profile.photo || typeof profile.photo !== "string") {
            setGoogleUserPhoto(null);
          }
          setGoogleUserPhoto(profile.photo);
        } else if (response.status === 401) {
          setGoogleStatus("signedOut");
        } else {
          console.error("Google session check returned", response.status);
          setGoogleStatus("checkFailed");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error("Could not check the Google session", err);
          setGoogleStatus("checkFailed");
        }
      }
    }

    void checkGoogleSession();

    return () => controller.abort();
  }, [token, sessionCheckAttempt]);

  let authStatus: AuthStatus = googleStatus;

  if (token) {
    if (tokenExpired === null) {
      authStatus = "checking";
    } else if (tokenExpired === false) {
      authStatus = "signedIn";
    }
  }

  function onGoogleLogout() {
    setGoogleStatus("signedOut");
    setGoogleUserId(null);
    setGoogleUserPhoto(null);
  }

  return (
    <div id="home-page">
      <Navbar
        authStatus={authStatus}
        onRetry={retryGoogleSession}
        googleUserPhoto={googleUserPhoto}
        token={token}
        setToken={setToken}
        setTokenExpired={setTokenExpired}
        onGoogleLogout={onGoogleLogout}
      />
      <PostIssue
        renderPosts={renderPosts}
        setRenderPosts={setRenderPosts}
        token={token}
        authStatus={authStatus}
      />
      <IssuesCards
        renderPosts={renderPosts}
        setRenderPosts={setRenderPosts}
        token={token}
        tokenExpired={tokenExpired}
        authStatus={authStatus}
        googleUserId={googleUserId}
      />
    </div>
  );
}
