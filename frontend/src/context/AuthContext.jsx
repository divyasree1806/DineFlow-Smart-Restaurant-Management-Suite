import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import api, { getStoredToken, setStoredToken } from "../services/api.js";

const AuthContext = createContext(null);

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

export function AuthProvider({ children }) {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [capabilities, setCapabilities] = useState({
    emailConfigured: false,
    cloudinaryConfigured: false,
  });
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((nextToken, nextUser) => {
    if (nextToken !== undefined) {
      setToken(nextToken || "");
      setStoredToken(nextToken || "");
    }
    setUser(nextUser || null);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      if (data?.user) {
        setUser(data.user);
        if (data.capabilities) setCapabilities(data.capabilities);
        return data.user;
      }
      return null;
    } catch (error) {
      if (error?.response?.status === 401) {
        applySession("", null);
      }
      return null;
    }
  }, [applySession]);

  // Hydrate authenticated user on app load (never clears guest cart or language!)
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const stored = getStoredToken();
        if (!stored) {
          // Also check HttpOnly cookie silently if present
          setLoading(false);
          return;
        }
        const { data } = await api.get("/auth/me");
        if (!active) return;
        if (data?.user) {
          setUser(data.user);
          if (data.capabilities) setCapabilities(data.capabilities);
        } else {
          applySession("", null);
        }
      } catch (err) {
        if (active && err?.response?.status === 401) {
          applySession("", null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, [applySession]);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    return data;
  }, []);

  const login = useCallback(
    async ({ identifier, password, rememberMe = false, expectedRole = "" }) => {
      const { data } = await api.post("/auth/login", {
        identifier,
        password,
        rememberMe,
        ...(expectedRole ? { expectedRole } : {}),
      });
      if (data?.token && data?.user) {
        applySession(data.token, data.user);
        // NOTE: dineflow_cart_v1 and dineflow_lang are intentionally untouched.
      }
      return data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session even if server is unreachable
    }
    applySession("", null);
    toast.success(t("auth.logoutSuccess"), {
      style: toastStyle,
      iconTheme: { primary: "#F4C95D", secondary: "#141417" },
    });
  }, [applySession, t]);

  const forgotPassword = useCallback(async (email) => {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data;
  }, []);

  const resetPassword = useCallback(async (resetToken, password, confirmPassword) => {
    const { data } = await api.post(`/auth/reset-password/${resetToken}`, {
      password,
      confirmPassword,
    });
    return data;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await api.put("/users/profile", payload);
    if (data?.user) setUser(data.user);
    return data;
  }, []);

  const changePassword = useCallback(
    async (payload) => {
      const { data } = await api.put("/users/change-password", payload);
      if (data?.token && data?.user) {
        applySession(data.token, data.user);
      }
      return data;
    },
    [applySession]
  );

  const uploadAvatar = useCallback(async (file) => {
    const formData = new FormData();
    formData.append("avatar", file);
    const { data } = await api.post("/users/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (data?.user) setUser(data.user);
    return data;
  }, []);

  const addAddress = useCallback(async (payload) => {
    const { data } = await api.post("/users/addresses", payload);
    if (data?.user) setUser(data.user);
    return data;
  }, []);

  const updateAddress = useCallback(async (addressId, payload) => {
    const { data } = await api.put(`/users/addresses/${addressId}`, payload);
    if (data?.user) setUser(data.user);
    return data;
  }, []);

  const deleteAddress = useCallback(async (addressId) => {
    const { data } = await api.delete(`/users/addresses/${addressId}`);
    if (data?.user) setUser(data.user);
    return data;
  }, []);

  const setDefaultAddress = useCallback(async (addressId) => {
    const { data } = await api.patch(`/users/addresses/${addressId}/default`);
    if (data?.user) setUser(data.user);
    return data;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      capabilities,
      loading,
      isAuthenticated: Boolean(user && token),
      register,
      login,
      logout,
      refreshProfile,
      forgotPassword,
      resetPassword,
      updateProfile,
      changePassword,
      uploadAvatar,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
    }),
    [
      user,
      token,
      capabilities,
      loading,
      register,
      login,
      logout,
      refreshProfile,
      forgotPassword,
      resetPassword,
      updateProfile,
      changePassword,
      uploadAvatar,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
};
