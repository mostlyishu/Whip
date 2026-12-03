import { Link } from "react-router-dom";

function LoginPage() {
  return (
    <main className="route-placeholder">
      <h1>Welcome back.</h1>

      <p>Sign in to your Whip workspace.</p>

      <Link to="/signup">
        Create an account
      </Link>

      <Link to="/">
        Back to Whip
      </Link>
    </main>
  );
}

export default LoginPage;