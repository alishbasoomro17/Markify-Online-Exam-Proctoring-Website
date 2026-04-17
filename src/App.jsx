import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ExamProvider } from "./context/ExamContext";
import { ToastProvider } from "./context/ToastContext";
import PrivateRoute from "./components/PrivateRoute";
import PublicRoute from "./components/PublicRoute";

// Student Pages
import StudentLogin from "./components/student/StudentLogin";
import StudentSignup from "./components/student/StudentSignup";
import ExamStart from "./pages/student/ExamStart";
import ExamPage from "./pages/student/ExamPage";
import ExamCompleted from "./pages/student/ExamCompleted";

// Admin Pages
import AdminLogin from "./components/admin/AdminLogin";
import AdminSignup from "./components/admin/AdminSignup";
import CreateExam from "./pages/admin/CreateExam";
import AdminDashboard from "./pages/admin/AdminDashboard";
import QuestionBank from "./pages/admin/QuestionBank";
import ExamResults from "./pages/admin/ExamResults";

import LandingPage from "./Landing";

export default function App() {
  return (
    <ToastProvider>
    <ExamProvider>
      <BrowserRouter>
        <Routes>
          {/* Public — redirect to dashboard if already logged in */}
          <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />

          {/* Student Auth */}
          <Route path="/student/login"  element={<PublicRoute><StudentLogin /></PublicRoute>} />
          <Route path="/student/signup" element={<PublicRoute><StudentSignup /></PublicRoute>} />

          {/* Student Protected */}
          <Route
            path="/student/start"
            element={
              <PrivateRoute role="student" redirectTo="/student/login">
                <ExamStart />
              </PrivateRoute>
            }
          />
          <Route
            path="/exam"
            element={
              <PrivateRoute role="student" redirectTo="/student/login">
                <ExamPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/completed"
            element={
              <PrivateRoute role="student" redirectTo="/student/login">
                <ExamCompleted />
              </PrivateRoute>
            }
          />

          {/* Admin Auth */}
          <Route path="/admin/login"  element={<PublicRoute><AdminLogin /></PublicRoute>} />
          <Route path="/admin/signup" element={<PublicRoute><AdminSignup /></PublicRoute>} />

          {/* Admin Protected */}
          <Route
            path="/admin/dashboard"
            element={
              <PrivateRoute role="teacher" redirectTo="/admin/login">
                <AdminDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/create"
            element={
              <PrivateRoute role="teacher" redirectTo="/admin/login">
                <CreateExam />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/questions"
            element={
              <PrivateRoute role="teacher" redirectTo="/admin/login">
                <QuestionBank />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/results/:examId"
            element={
              <PrivateRoute role="teacher" redirectTo="/admin/login">
                <ExamResults />
              </PrivateRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ExamProvider>
    </ToastProvider>
  );
}
