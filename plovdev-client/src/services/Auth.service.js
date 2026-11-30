const API_URL = import.meta.env.VITE_API_BASE_URL?.trim() ?? import.meta.env.VITE_API_URL?.trim() ?? "";
const API_BASE = API_URL ? (API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`) : "/api/v1";

// ─── Auth Service ──────────────────────────────────────────────────────────────
// All raw HTTP calls for auth endpoints.
// AuthContext and components import from here — never fetch directly.

/**
 * POST /auth/register
 * @param {{ fullName: string, email: string, password: string }} body
 * @returns {{ message: string, userId: number }}
 */
export const registerService = async ({ fullName, email, password }) => {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fullName, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Registration failed");
  return data; // { message, userId }
};

/**
 * POST /auth/login
 * Sets httpOnly refreshToken cookie on the browser via the backend.
 * @param {{ email: string, password: string }} body
 * @returns {{ message: string, accessToken: string }}
 */
export const loginService = async ({ email, password }) => {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // receive the refreshToken cookie
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Login failed");
  return data; // { message, accessToken }
};

/**
 * POST /auth/logout
 * Sends the httpOnly refreshToken cookie so the backend can revoke it.
 * Requires Authorization header with current accessToken.
 * @param {string} accessToken
 * @returns {{ message: string }}
 */
export const logoutService = async (accessToken) => {
  const headers = {};
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers,
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Logout failed");
  return data;
};

let activeRefreshPromise = null;

/**
 * POST /auth/refreshtoken
 * Uses the httpOnly refreshToken cookie automatically (credentials: include).
 * Deduplicates concurrent calls to prevent database rotation race conditions.
 * @returns {Promise<{ accessToken: string } | null>}  null on failure
 */
export const refreshTokenService = async () => {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refreshtoken`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return null;
      return await res.json(); // { accessToken }
    } catch {
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
};

export const getMeService = async (accessToken) => {
  const res = await fetch(`${API_BASE}/users/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message ?? "Failed to fetch user");
    error.status = res.status;
    throw error;
  }
  return data; // { user }
};

/**
 * POST /auth/forgot-password
 * @param {{ email: string }} body
 * @returns {{ message: string, userId: number }}
 */
export const forgotPasswordService = async ({ email }) => {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Failed to send reset email");
  return data; // { message, userId }
};

/**
 * POST /auth/verify-forgot-otp
 * Sets httpOnly resetToken cookie on success.
 * @param {{ userId: number, email: string, code: string }} body
 * @returns {{ message: string }}
 */
export const verifyForgotOtpService = async ({ userId, email, code }) => {
  const res = await fetch(`${API_BASE}/auth/verify-forgot-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // receive the resetToken cookie
    body: JSON.stringify({ userId, email, code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "OTP verification failed");
  return data;
};

/**
 * POST /auth/reset-password
 * Reads the httpOnly resetToken cookie server-side.
 * @param {{ newPassword: string }} body
 * @returns {{ message: string, accessToken: string }}
 */
export const resetPasswordService = async ({ newPassword }) => {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // send the resetToken cookie
    body: JSON.stringify({ newPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Password reset failed");
  return data; // { message, accessToken }
};

/**
 * POST /auth/change-password  (requires Authorization header)
 * @param {{ oldPassword: string, newPassword: string }} body
 * @param {string} accessToken
 * @returns {{ message: string }}
 */
export const changePasswordService = async ({ oldPassword, newPassword }, accessToken) => {
  const res = await fetch(`${API_BASE}/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    credentials: "include",
    body: JSON.stringify({ oldPassword, newPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Password change failed");
  return data;
};

/**
 * GET /auth/google
 * Redirects the browser to the backend Google OAuth flow.
 * The backend will set a short-lived secure cookie and redirect to FRONTEND_URL/oauth-callback on success.
 * This is a navigation function — it has no return value.
 */
export const googleLoginService = () => {
  window.location.href = `${API_BASE}/auth/google`;
};

/**
 * GET /auth/oauth-token
 * Exchanges the short-lived oauthToken cookie for the accessToken JSON.
 * @returns {{ accessToken: string }}
 */
export const getOAuthTokenService = async () => {
  const res = await fetch(`${API_BASE}/auth/oauth-token`, {
    method: "GET",
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "OAuth exchange failed");
  return data; // { accessToken }
};

/**
 * POST /auth/verify-otp
 * Verifies email OTP during registration and logs the user in on success.
 * @param {{ userId: number, code: string }} body
 * @returns {{ message: string, accessToken: string }}
 */
export const verifyOtpService = async ({ userId, code }) => {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // receive the refreshToken cookie
    body: JSON.stringify({ userId, code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "OTP verification failed");
  return data; // { message, accessToken }
};

/**
 * POST /auth/resend-otp
 * Resends verification OTP to the user's email.
 * @param {{ userId: number }} body
 * @returns {{ message: string }}
 */
export const resendOtpService = async ({ userId }) => {
  const res = await fetch(`${API_BASE}/auth/resend-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Failed to resend OTP");
  return data;
};

/**
 * DELETE /auth/withdraw
 * Deletes the user account.
 * @param {{ password?: string }} body
 * @param {string} accessToken
 * @returns {{ message: string }}
 */
export const withdrawService = async ({ password, reason, feedback }, accessToken) => {
  const res = await fetch(`${API_BASE}/auth/withdraw`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    credentials: "include",
    body: JSON.stringify({ password, reason, feedback }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Failed to withdraw account");
  return data;
};

