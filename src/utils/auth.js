import axios from "axios";

const apiBaseUrl = "/api";

export const clearAuth = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
};

export const getToken = () => localStorage.getItem("token");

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
