import { useContext } from "react";
import AuthContext from "../context/AuthContext";

/**
 * useAuth - Hook to consume the AuthContext anywhere inside AuthProvider.
 *
 * @example
 * const { isAuthenticated, login, logout, getToken, user } = useAuth();
 */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
