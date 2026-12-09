// Node modules
import React from "react";
import { useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { useNavigate } from "react-router";

// Custom modules
import Login from "./Login/Login.tsx";
import Register from "./Register/Register.tsx";
import ResetPwd from "./ResetPwd/ResetPwd.tsx";
import { API_URL } from "../../api/apiUrl.ts";
import NotFound from "../NotFound/NotFound.tsx";

import {
  clearPasswordSessionAfterReset,
  fetchWithPasswordRefresh,
  savePasswordTokenPair,
} from "./Functions/AuthFunctions.ts";

type AuthBody = {
  user_name: string;
  password: string;
  email?: string;
  new_password?: string;
};

// Messages for the ?notice= codes the backend adds when redirecting here
const NOTICE_MESSAGES = new Map<string, string>([
  [
    "google-canceled",
    "Google sign-in was canceled. You can try again or sign in with your username and password.",
  ],
  [
    "use-existing-sign-in",
    "This email already has an account. Sign in with your username and password.",
  ],
]);

export default function Auth() {
  const { logRoute } = useParams<string>();

  const [searchParams] = useSearchParams();
  const noticeMessage = NOTICE_MESSAGES.get(searchParams.get("notice") ?? "");

  const [userName, setUserName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token"),
  );
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const navigate = useNavigate();

  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (token) {
    headers.set("authorization", token);
  }

  const apiPost = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    let url: string = "";
    let method: string = "";
    let body: AuthBody;

    switch (logRoute) {
      case "login":
        url = `${API_URL}/auth/login`;
        method = "POST";
        body = { user_name: userName, password };
        break;
      case "register":
        url = `${API_URL}/auth/register`;
        method = "POST";
        body = { user_name: userName, email, password };
        break;
      case "reset":
        url = `${API_URL}/auth/reset`;
        body = { user_name: userName, password, new_password: newPassword };
        method = "PUT";
        break;
      default:
        return;
    }

    const sendRequest = logRoute === "reset" ? fetchWithPasswordRefresh : fetch;
    sendRequest(url, {
      method: method,
      body: JSON.stringify(body),
      headers,
    })
      .then(async (res) => {
        const data: unknown = await res.json();

        if (typeof data !== "object" || data === null) {
          throw new Error("The server returned an unexpected response.");
        }

        const message =
          "message" in data && typeof data.message === "string"
            ? data.message
            : "";

        if (!res.ok) {
          throw new Error(message || `Request failed (${res.status}).`);
        }

        if (logRoute === "reset") {
          if (token) clearPasswordSessionAfterReset(token);

          setToken(localStorage.getItem("token"));
          setPassword("");
          setNewPassword("");
          setSuccess("Password updated. Sign in with your new password.");
          navigate("/auth/login", { replace: true });
          return;
        }

        if (logRoute === "login" || logRoute === "register") {
          if (
            !("token" in data) ||
            typeof data.token !== "string" ||
            data.token.trim() === ""
          ) {
            throw new Error("The server did not return the expected token.");
          }

          if (
            !("refreshToken" in data) ||
            typeof data.refreshToken !== "string" ||
            data.refreshToken.trim() === ""
          ) {
            throw new Error(
              "The server did not return the expected refresh token.",
            );
          }

          savePasswordTokenPair(data.token, data.refreshToken);
          setToken(data.token);
        }

        setSuccess(message || "Request completed successfully.");
        navigate("/home");
      })
      .catch((err: unknown) => {
        setSuccess("");
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
        );
      });
  };

  return (
    <>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {noticeMessage && (
        <div className="alert alert-info" role="status">
          {noticeMessage}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}
      {logRoute === "login" ? (
        <Login
          userName={userName}
          setUserName={setUserName}
          password={password}
          setPassword={setPassword}
          apiPost={apiPost}
        />
      ) : logRoute === "register" ? (
        <Register
          setUserName={setUserName}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          apiPost={apiPost}
        />
      ) : logRoute === "reset" ? (
        <ResetPwd
          userName={userName}
          setUserName={setUserName}
          password={password}
          setPassword={setPassword}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          apiPost={apiPost}
        />
      ) : (
        <NotFound />
      )}
    </>
  );
}
