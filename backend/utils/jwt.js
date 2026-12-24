import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = "dineflow_token";

export const getJwtSecret = () => {
  if (!env.jwtSecret || env.jwtSecret.includes("replace_with")) {
    throw new Error(
      "JWT_SECRET is not securely configured in backend/.env. Please set a strong random secret."
    );
  }
  return env.jwtSecret;
};

export const signAuthToken = (user, rememberMe = false) => {
  const expiresIn = rememberMe ? "30d" : env.jwtExpiresIn || "7d";
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn }
  );
};

export const verifyAuthToken = (token) => jwt.verify(token, getJwtSecret());

export const setAuthCookie = (res, token, rememberMe = false) => {
  const maxAgeMs = rememberMe
    ? 30 * 24 * 60 * 60 * 1000
    : 7 * 24 * 60 * 60 * 1000;

  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? "none" : "lax",
    maxAge: maxAgeMs,
    path: "/",
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? "none" : "lax",
    path: "/",
  });
};
