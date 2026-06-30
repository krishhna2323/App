import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

// Auth is via httpOnly cookies set by the backend on /api/auth/login.
// No tokens are stored in localStorage (avoids XSS exfiltration).
const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

export default api;
