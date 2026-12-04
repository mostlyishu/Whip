import AuthLayout from "../layouts/AuthLayout";
import AuthForm from "../components/auth/AuthForm";

function SignupPage() {
  return (
    <AuthLayout>
      <AuthForm mode="signup" />
    </AuthLayout>
  );
}

export default SignupPage;