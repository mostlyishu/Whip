import BrandMark from "../ui/BrandMark";

import "../../styles/auth.css";

function AuthLoading() {
  return (
    <main
      className="auth-loading-screen"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="auth-loading-content">
        <div className="auth-loading-mark">
          <div className="auth-loading-ring" />

          <BrandMark size={42} />
        </div>

        <h1>whip.</h1>

        <p>Preparing your workspace...</p>
      </div>

      <footer>
        Think. Ask. Whip.
      </footer>
    </main>
  );
}

export default AuthLoading;