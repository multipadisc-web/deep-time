import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

export const clearAuth = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
};

export const verifyToken = async (token) => {
  if (!token) {
    return false;
  }

  try {
    await axios.get(`${apiBaseUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      timeout: 8000
    });

    return true;
  } catch (error) {
    clearAuth();
    return false;
  }
};
