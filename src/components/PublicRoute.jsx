import { Navigate } from "react-router-dom";

/**
 * Wraps public-only pages (login, signup, landing).
 * If the user already has a valid session in localStorage, redirect them
 * to their role-appropriate home instead of showing the page again.
 */
export default function PublicRoute({ children }) {
  const token = localStorage.getItem("auth_token");
  const user  = JSON.parse(localStorage.getItem("current_user") || "null");

  if (token && user) {
    const dest = user.role === "teacher" ? "/admin/dashboard" : "/student/start";
    return <Navigate to={dest} replace />;
  }

  return children;
}
