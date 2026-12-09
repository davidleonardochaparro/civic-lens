import type { useAPI } from "../../../../hooks/useAPI";

type ApiCall = ReturnType<typeof useAPI>["apiCall"];

type Issue = {
  id: number;
  title: string;
  description: string;
  category: string;
  status: string;
  votes: number;
  user_id: number | null;
  photoUrl: string | null;
  username?: string | null;
  photo?: string | null;
  createdAt: string;
  updatedAt: string;
  hasVoted: boolean;
  votesLoadedForUserId?: number;
};

type IssueWithUsername = {
  id: number;
  title: string;
  description: string;
  category: string;
  status: string;
  votes: number;
  user_id: number | null;
  photoUrl: string | null;
  username?: string | null;
  createdAt: string;
  updatedAt: string;
  hasVoted: boolean;
  votesLoadedForUserId?: number;
};

type IssueResponse = {
  message: string;
  allIssues: Issue[];
};

type VoteResponse = {
  id: number;
  votes: number;
  hasVoted: boolean;
};

type APIResponse = {
  message: string;
  user: User;
};

type UserResponse = {
  message: string;
  user: {
    user_name: string;
    photo?: string;
  };
};

type Payload = {
  id: number;
  iat: number;
  exp: number;
};

type User = {
  user_name: string;
  photo?: string;
};

type AuthStatus = "checking" | "signedIn" | "signedOut" | "checkFailed";

type IssuesCardsProps = {
  renderPosts: boolean;
  setRenderPosts: React.Dispatch<React.SetStateAction<boolean>>;
  token: string | null;
  tokenExpired: boolean | null;
  authStatus: AuthStatus;
  googleUserId: number | null;
};

export type {
  ApiCall,
  Issue,
  IssueWithUsername,
  IssuesCardsProps,
  IssueResponse,
  VoteResponse,
  User,
  APIResponse,
  UserResponse,
  Payload,
};
