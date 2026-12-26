import axios from "axios";
import { normalizeAuthToken } from "./utils/authToken";

const MAX_STARTUP_RETRIES = 6;
const STARTUP_RETRY_DELAY_MS = 1000;
const MAX_STARTUP_RETRY_DELAY_MS = 5000;

const configuredBaseURL = import.meta.env.VITE_API_URL?.trim();
const isLocalBaseURL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(?:\/|$)/i.test(configuredBaseURL || "");
const baseURL = import.meta.env.PROD && isLocalBaseURL
  ? "/api"
  : configuredBaseURL || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

const api = axios.create({
  baseURL,
});

api.interceptors.request.use((config) => {
  const token = normalizeAuthToken(localStorage.getItem("token"));
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const isStartupResponse = error.response?.status === 503
    && error.response.data?.message === "Backend is initializing.";
  const isGetRequest = config?.method?.toLowerCase() === "get";

  if (!isStartupResponse || !isGetRequest) {
    return Promise.reject(error);
  }

  const retryCount = config.startupRetryCount || 0;
  if (retryCount >= MAX_STARTUP_RETRIES) {
    return Promise.reject(error);
  }

  config.startupRetryCount = retryCount + 1;
  const delay = Math.min(
    STARTUP_RETRY_DELAY_MS * (2 ** retryCount),
    MAX_STARTUP_RETRY_DELAY_MS,
  );
  await new Promise((resolve) => window.setTimeout(resolve, delay));
  return api.request(config);
});

export default api;