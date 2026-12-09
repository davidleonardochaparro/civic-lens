import { Link } from "react-router";

export default function NotFound() {
  return (
    <main className="container py-5 text-center">
      <h1 className="display-6">Page not found</h1>
      <p className="text-secondary">
        The page you're looking for doesn't exist.
      </p>
      <Link to="/home" className="btn btn-primary">
        Go to the home page
      </Link>
    </main>
  );
}
