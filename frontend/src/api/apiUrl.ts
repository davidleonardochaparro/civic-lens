const apiUrl = import.meta.env.VITE_API_URL;

if (!apiUrl) {
  throw new Error(
    "VITE_API_URL is not set. Add it to frontend/.env.development or frontend/.env.production.",
  );
}

// Strip a trailing slash so `${API_URL}/issues` never becomes "//issues"
export const API_URL: string = apiUrl.replace(/\/+$/, "");
