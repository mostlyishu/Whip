import AuthLayout from "../layouts/AuthLayout";
import AuthForm from "../components/auth/AuthForm";

function LoginPage() {
  return (
    <AuthLayout>
      <AuthForm mode="login" />
    </AuthLayout>
  );
}

export default LoginPage;