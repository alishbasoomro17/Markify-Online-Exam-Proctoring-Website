import axios from "axios";
import { auth } from "../firebase";

const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({ baseURL: BASE_URL });

// Attach token + log every outgoing request.
// Uses auth.currentUser.getIdToken() so Firebase silently refreshes
// the underlying credential when the 1-hour ID token expires —
// critical for students taking long exams.
api.interceptors.request.use(async (config) => {
  try {
    const user = auth.currentUser;
    if (user) {
      const freshToken = await user.getIdToken(); // returns cached token or refreshes if expired
      config.headers.Authorization = `Bearer ${freshToken}`;
      localStorage.setItem("auth_token", freshToken); // keep localStorage in sync
    } else {
      const token = localStorage.getItem("auth_token");
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    const token = localStorage.getItem("auth_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  console.log(`[API →] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
  return config;
});

// Log responses and auto-logout on 401
api.interceptors.response.use(
  (response) => {
    console.log(`[API ←] ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url;
    console.error(`[API ✗] ${status ?? "ERR"} ${url} —`, error.response?.data?.error || error.message);
    if (status === 401) {
      const user = JSON.parse(localStorage.getItem("current_user") || "null");
      localStorage.removeItem("auth_token");
      localStorage.removeItem("current_user");
      const loginPath = user?.role === "teacher" ? "/admin/login" : "/student/login";
      window.location.href = loginPath;
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  signup:         (data)  => api.post("/auth/signup", data),
  signin:         (data)  => api.post("/auth/signin", data),
  providerSignin: (data)  => api.post("/auth/provider-signin", data),
  forgotPassword: (email) => api.post("/auth/forgot-password", { email }),
  logout:         (userId)=> api.post("/auth/logout", { userId }),
};

// ─── Exams ────────────────────────────────────────────────────────────────────
export const examsAPI = {
  // Teacher
  getAll:     ()         => api.get("/exams"),
  create:     (data)     => api.post("/exams", data),
  getById:    (id)       => api.get(`/exams/${id}`),
  update:     (id, data) => api.put(`/exams/${id}`, data),
  remove:     (id)       => api.delete(`/exams/${id}`),
  getResults: (id)       => api.get(`/exams/${id}/results`),
  reportViolation: (examId, violationData) => api.post(`/exams/${examId}/violation`, violationData),

  // Student
  verify:       (exam_code, passcode) => api.post("/exams/verify", { exam_code, passcode }),
  startAttempt: (examId)              => api.post(`/exams/${examId}/attempt`),
};

// ─── Question Bank ────────────────────────────────────────────────────────────
export const questionsAPI = {
  getAll:  ()         => api.get("/questions"),
  create:  (data)     => api.post("/questions", data),
  update:  (id, data) => api.put(`/questions/${id}`, data),
  remove:  (id)       => api.delete(`/questions/${id}`),
};

// ─── Submissions ──────────────────────────────────────────────────────────────
export const submissionsAPI = {
  submit:          (data) => api.post("/submissions", data),
  getById:         (id)   => api.get(`/submissions/${id}`),
  getMySubmissions: ()    => api.get("/submissions/student/me"),
};

export default api;