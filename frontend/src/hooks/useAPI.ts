// Node modules
import { useState } from "react";
import { useCallback } from "react";

// Custom modules
import { fetchWithPasswordRefresh } from "../components/Auth/Functions/AuthFunctions";
import { API_URL } from "../api/apiUrl";

type APIRes = {
  message: string;
};

type APIPostReturn = {
  apiCall: <T>(
    method: string,
    endpoint: string,
    headers: Headers,
    body?: object,
  ) => Promise<T>;
  loading: boolean | null;
  err: boolean | null | unknown;
};

export const useAPI = (): APIPostReturn => {
  const [loading, setLoading] = useState<boolean | null>(null);
  const [err, setErr] = useState<boolean | null | unknown>(null);

  const apiCall = useCallback(
    async <T>(
      method: string,
      endpoint: string,
      headers: Headers,
      body?: object,
    ): Promise<T> => {
      setLoading(true);
      setErr(null);

      try {
        const url = `${API_URL}/${endpoint}`;
        const options: RequestInit = {
          method,
          headers,
          credentials: "include",
          body: body ? JSON.stringify(body) : undefined,
        };

        const res = await fetchWithPasswordRefresh(url, options);

        const data: APIRes = await res.json();

        if (!res.ok) throw new Error(data.message || "Request failed");

        return data as T;
      } catch (err) {
        setErr(err instanceof Error ? err.message : "Unknown error occurred");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { apiCall, loading, err };
};
