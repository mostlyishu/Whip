import {
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

function AuthButton({
  children,
  loading = false,
  disabled = false,
}) {
  return (
    <button
      type="submit"
      className="auth-submit-button"
      disabled={disabled || loading}
      aria-busy={loading}
    >
      {loading ? (
        <>
          <LoaderCircle
            size={19}
            className="auth-spinner"
          />
          <span>Please wait...</span>
        </>
      ) : (
        <>
          <span>{children}</span>
          <ArrowRight size={18} />
        </>
      )}
    </button>
  );
}

export default AuthButton;