import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ExamProvider } from "./context/ExamContext";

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
import LandingPage from "./Landing";

export default function App() {
  return (
    <ExamProvider>
      <BrowserRouter>
        <Routes>
          {/* Default Route */}
          <Route path="/" element={<LandingPage />} />

          {/* Student Auth & Portal */}
          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/student/signup" element={<StudentSignup />} />
          <Route path="/student/start" element={<ExamStart />} />
          <Route path="/exam" element={<ExamPage />} />
          <Route path="/completed" element={<ExamCompleted />} />

          {/* Admin Auth & Portal */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/signup" element={<AdminSignup />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/create" element={<CreateExam />} />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ExamProvider>
  );
}