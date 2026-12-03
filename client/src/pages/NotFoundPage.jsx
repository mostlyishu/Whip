import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import BrandMark from "../components/ui/BrandMark";

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <div className="not-found-content">
        <div className="not-found-brand">
          <BrandMark size={48} />
        </div>

        <span className="not-found-code">
          ERROR 404
        </span>

        <h1>Lost in thought?</h1>

        <p>
          The page you're looking for doesn't
          exist or may have been moved.
        </p>

        <Link
          to="/"
          className="not-found-button"
        >
          <ArrowLeft size={18} />
          Back to Whip
        </Link>
      </div>

      <footer className="not-found-footer">
        Think. Ask. Whip.
      </footer>
    </main>
  );
}

export default NotFoundPage;