import { LoaderCircle } from "lucide-react";
function GoogleButton({
  onClick,
  disabled = false,
  loading = false,
}) {
  return (
    <button
      type="button"
      className="auth-google-button"
      onClick={onClick}
          disabled={disabled || loading}
          aria-busy={loading}
          title="Continue with Google"
    >

          {loading ? (
              <LoaderCircle
                  size={18}
                  className="auth-spinner"
              />
          ) : (
      <svg
        width="18"
        height="18"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <path
          fill="#4285F4"
          d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"
        />
        <path
          fill="#34A853"
          d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44z"
        />
        <path
          fill="#FBBC05"
          d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6z"
        />
        <path
          fill="#EA4335"
          d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 15.2l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4z"
        />
      </svg>
      )}

          <span>
              {loading
                  ? "Connecting to Google..."
                  : "Continue with Google"}
          </span>
    </button>
  );
}

export default GoogleButton;