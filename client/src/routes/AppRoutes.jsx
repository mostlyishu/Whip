import {
  Routes,
  Route,
} from "react-router-dom";

import ChatPage from "../pages/ChatPage";
import LoginPage from "../pages/LoginPage";
import SignupPage from "../pages/SignupPage";
import NotFoundPage from "../pages/NotFoundPage";
import AuthCallbackPage from "../pages/AuthCallbackPage";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

import "../styles/routes.css";

function AppRoutes() {
  return (
    <Routes>
      {/* Protected routes */}

      <Route element={<ProtectedRoute />}>
        <Route
          path="/"
          element={<ChatPage />}
        />
      </Route>

      {/* Public authentication routes */}

      <Route element={<PublicRoute />}>
        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/signup"
          element={<SignupPage />}
        />
      </Route>

          <Route
              path="/auth/callback"
              element={<AuthCallbackPage />}
          />

      {/* Fallback route */}

      <Route
        path="*"
        element={<NotFoundPage />}
      />
    </Routes>
  );
}

export default AppRoutes;