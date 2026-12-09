// Custom modules
import { fetchWithPasswordRefresh } from "../../../Auth/Functions/AuthFunctions";
import { API_URL } from "../../../../api/apiUrl";

// Types
import type { Issue, IssueResponse, Payload } from "../Types/IssuesCardsTypes";

// Saves the fetched issues in 'data' state variable
async function fetchIssues(
  token: string | null,
  viewerId: number | null,
  signal: AbortSignal,
  setError: React.Dispatch<React.SetStateAction<string>>,
  setData: React.Dispatch<React.SetStateAction<Issue[] | null>>,
) {
  try {
    const baseUrl: string = API_URL;
    const { allIssues } = await fetchData<IssueResponse>(`${baseUrl}/issues`, {
      signal,
    });
    let likedIssueIds = new Set<number>();
    let votesLoadedForUserId: number | undefined;
    let voteError = "";

    if (viewerId !== null) {
      const headers = new Headers();

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      try {
        const { issueIds } = await fetchData<{ issueIds: number[] }>(
          `${baseUrl}/issue-votes/me`,
          {
            headers,
            credentials: "include",
            signal,
          },
        );

        likedIssueIds = new Set(issueIds);
        votesLoadedForUserId = viewerId;
      } catch {
        if (signal.aborted) return;
        voteError = "Could not load your saved likes. Reload to try again.";
      }
    }

    if (signal.aborted) return;

    setData(
      allIssues.map((issue) => ({
        ...issue,
        hasVoted: likedIssueIds.has(issue.id),
        votesLoadedForUserId,
      })),
    );
    setError(voteError);
  } catch (error) {
    if (signal.aborted) return;

    setData(null);
    setError(error instanceof Error ? error.message : "Could not load issues.");
  }
}

// Fetches all the issues from the database
async function fetchData<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetchWithPasswordRefresh(url, options);

  if (!res.ok) {
    throw new Error(`Request failed: HTTP ${res.status}`);
  }

  return (await res.json()) as T;
}

// Organizes the posts from the newest to the latest
function organizeData(data: Issue[]): Issue[] | undefined {
  if (!data) return;
  return data.toSorted(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

// Decodes the JWT token to get the payload info
function decodeToken(
  token: string | null,
  tokenExpired: boolean | null,
  setUserId: React.Dispatch<React.SetStateAction<number>>,
): void {
  if (!token || tokenExpired || tokenExpired === null) return;
  const base64URL: string = token.split(".")[1];
  const base64 = base64URL.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    window
      .atob(base64)
      .split("")
      .map(function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      })
      .join(""),
  );
  const objectPayload: Payload = JSON.parse(jsonPayload);
  setUserId(objectPayload.id);
}

export { organizeData, fetchIssues, decodeToken };
