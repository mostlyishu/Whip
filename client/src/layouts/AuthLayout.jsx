import { Link } from "react-router-dom";
import BrandMark from "../components/ui/BrandMark";

import "../styles/auth.css";

function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <section className="auth-brand-panel">
        <Link
          to="/"
          className="auth-brand"
          aria-label="Whip home"
        >
          <BrandMark size={30} />
          <span>whip.</span>
        </Link>

        <div className="auth-brand-content">
          <span className="auth-eyebrow">
            THE INTELLIGENCE WORKSPACE
          </span>

          <h1>
            Your next big idea
            <br />
            <span>starts here.</span>
          </h1>

          <p>
            Think deeper. Create freely.
            Explore the possibilities.
          </p>

          <div
            className="auth-artwork"
            aria-hidden="true"
          >
            <svg viewBox="0 0 320 220">
              {Array.from(
                { length: 14 },
                (_, index) => (
                  <path
                    key={index}
                    d={`
                      M ${20 + index * 4} ${20 + index * 5}
                      L ${85 + index * 2} ${195 - index * 3}
                      L 160 ${80 + index * 4}
                      L ${235 - index * 2} ${195 - index * 3}
                      L ${300 - index * 4} ${20 + index * 5}
                    `}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    opacity={0.9 - index * 0.05}
                  />
                )
              )}
            </svg>
          </div>
        </div>

        <footer className="auth-brand-footer">
          <span className="auth-status-dot" />
          Built for curious minds.
        </footer>
      </section>

      <section className="auth-form-panel">
        <div className="auth-mobile-brand">
          <Link to="/" className="auth-brand">
            <BrandMark size={28} />
            <span>whip.</span>
          </Link>
        </div>

        <div className="auth-form-container">
          {children}
        </div>

        <footer className="auth-footer">
          Think. Ask. Whip.
        </footer>
      </section>
    </main>
  );
}

export default AuthLayout;