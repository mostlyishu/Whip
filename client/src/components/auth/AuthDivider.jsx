function AuthDivider({
  children = "or continue with email",
}) {
  return (
    <div className="auth-divider">
      <span />
      <p>{children}</p>
      <span />
    </div>
  );
}

export default AuthDivider;