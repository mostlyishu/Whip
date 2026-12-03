import { Link } from "react-router-dom";

function SignupPage() {
  return (
    <main className="route-placeholder">
      <h1>Start creating with Whip.</h1>

      <p>Create your personal AI workspace.</p>

      <Link to="/login">
        Already have an account? Sign in
      </Link>

      <Link to="/">
        Back to Whip
      </Link>
    </main>
  );
}

export default SignupPage;