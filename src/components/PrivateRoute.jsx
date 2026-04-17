import { Navigate } from "react-router-dom";

/**
 * Protects a route by checking localStorage for a valid auth token and role.
 * @param {string} role - Required role: "teacher" | "student"
 * @param {string} redirectTo - Where to send unauthenticated users
 */
export default function PrivateRoute({ children, role, redirectTo }) {
  const token = localStorage.getItem("auth_token");
  const user = JSON.parse(localStorage.getItem("current_user") || "null");

  if (!token || !user) {
    return <Navigate to={redirectTo} replace />;
  }

  if (role && user.role !== role) {
    // Logged in as the wrong role — send them to their own portal
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
