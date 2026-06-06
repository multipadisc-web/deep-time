import axios from "axios";
import router from "../router";
import { clearAuth } from "./auth";

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json"
  }
});

request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();

      if (router.currentRoute.value.path !== "/login") {
        router.replace("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default request;
