import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getMeService, logoutService, refreshTokenService } from "../services/Auth.service";
import { io } from "socket.io-client";
import { AlertTriangle } from "lucide-react";

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Broadcast Channel (syncs session state across tabs) ──────────────────────
const authChannel = new BroadcastChannel("auth_channel");

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  /** accessToken lives ONLY in memory — never localStorage / sessionStorage */
  const [accessToken, setAccessToken] = useState(null);
  const [user, setUser]               = useState(null);
  const [loading, setLoading]         = useState(true); // true while bootstrap runs
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // keep a ref so interval callbacks always read the latest token
  const tokenRef = useRef(accessToken);
  const lastRefreshTimeRef = useRef(0);
  const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    tokenRef.current = accessToken;
    console.log("Current in-memory accessToken updated:", accessToken);
  }, [accessToken]);

  // Connect / Disconnect socket based on authentication status
  useEffect(() => {
    if (!accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
      }
      return;
    }

    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "";
    let socketUrl = apiBaseUrl;
    if (socketUrl.endsWith("/api/v1")) {
      socketUrl = socketUrl.slice(0, -7);
    } else if (socketUrl.endsWith("/api")) {
      socketUrl = socketUrl.slice(0, -4);
    }

    if (!socketUrl) {
      const hostname = window.location.hostname;
      if (hostname === "localhost" || hostname === "127.0.0.1") {
        socketUrl = "http://localhost:5000";
      } else {
        socketUrl = "https://api.plovdev.site";
      }
    }

    const newSocket = io(socketUrl, {
      auth: { token: accessToken },
      transports: ["websocket"]
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken]);

  // ── Helpers ────────────────────────────────────────────────────────────────

  const clearSession = useCallback(() => {
    setAccessToken(null);
    tokenRef.current = null;
    setUser(null);
    sessionStorage.removeItem("accessToken");
    localStorage.removeItem("recruiter_jobs");
    localStorage.removeItem("recruiter_survey_reason");
  }, []);


  /** Store the token, then fetch /users/me to hydrate user state.
   *
   * IMPORTANT: We do NOT set accessToken in memory until /users/me succeeds.
   * This prevents isAuthenticated from briefly flickering true with a stale token.
   *
   * IMPORTANT: saveToken NEVER calls navigate(). Navigation is the responsibility of:
   *   - Route guards (userdashboard.jsx) for page-load redirects
   *   - The auto-refresh interval for mid-session expiry redirects
   * This prevents the race condition where two rapid page refreshes both hit
   * /refreshtoken simultaneously — one wins, one fails — and the loser falsely
   * redirects the user to login.
   */
  const saveToken = useCallback(async (token) => {
    if (!token) {
      clearSession();
      return;
    }

    // Speculatively write to sessionStorage so the token survives a tab refresh,
    // but do NOT set in-memory accessToken yet — wait for server confirmation.
    sessionStorage.setItem("accessToken", token);

    try {
      const data = await getMeService(token);
      // ✅ Server confirmed the token — now commit to in-memory state
      setAccessToken(token);
      tokenRef.current = token;
      setUser(data.user);
    } catch (err) {
      console.error("Profile fetch error:", err);
      // Token rejected — clear the speculative sessionStorage entry
      sessionStorage.removeItem("accessToken");

      if (err.status === 403) {
        clearSession();
        navigate("/login?error=suspended");
        return;
      }

      if (err.status === 401) {
        // Try a silent refresh before giving up
        try {
          const refreshData = await refreshTokenService();
          if (refreshData?.accessToken) {
            const newToken = refreshData.accessToken;
            sessionStorage.setItem("accessToken", newToken);
            const userData = await getMeService(newToken);
            // ✅ Refresh succeeded — commit new token
            setAccessToken(newToken);
            tokenRef.current = newToken;
            setUser(userData.user);
          } else {
            // Refresh cookie gone/invalid — clear state silently.
            // Route guard will redirect to login when it sees !isAuthenticated.
            clearSession();
          }
        } catch {
          // Network error or race condition (another tab already rotated the token).
          // Clear state silently — route guard handles the redirect.
          clearSession();
        }
      } else {
        // 404, 500, network error — clear without redirecting
        clearSession();
      }
    }
  }, [clearSession]);

  /** Silent refresh — delegates the HTTP call to Auth.service.js */
  const silentRefresh = useCallback(async (force = false) => {
    const now = Date.now();
    const TWO_MINUTES = 2 * 60 * 1000;
    if (!force && (now - lastRefreshTimeRef.current < TWO_MINUTES)) {
      return tokenRef.current;
    }

    try {
      const data = await refreshTokenService(); // sends httpOnly cookie automatically
      if (data?.accessToken) {
        lastRefreshTimeRef.current = now;
        await saveToken(data.accessToken);
        return data.accessToken;
      }
    } catch {
      // Network error — stay logged out
    }
    return null;
  }, [saveToken]);

  useEffect(() => {
    const bootstrap = async () => {
      // If we are on the OAuth callback page, let the OAuthCallback component handle the exchange
      if (location.pathname === "/oauth-callback") {
        setLoading(false);
        return;
      }

      // 1. Check if we already have a token in sessionStorage
      const savedToken = sessionStorage.getItem("accessToken");
      if (savedToken) {
        // Validate the saved token against the server.
        // saveToken internally handles 401 by attempting a silent refresh.
        // We must fully await it before calling setLoading(false) so the
        // route guard never briefly shows a protected page for a stale session.
        await saveToken(savedToken);
        setLoading(false);
        return;
      }

      // 2. No saved token → try silent refresh via httpOnly cookie.
      //    Re-authenticates users who still have a valid refresh cookie.
      await silentRefresh();

      // 3. After bootstrap completes, set loading = false.
      //    If no valid session exists, isAuthenticated will be false.
      //    Route guards (userdashboard.jsx) handle the redirect to /login automatically —
      //    we never navigate() here to avoid race-condition false-logouts.
      setLoading(false);
    };

    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // ← intentionally empty: runs once on mount only

  // ── Auto-refresh every 6 minutes (> 5min refresh token — lets token expire for testing) ─
  // TODO: restore to 14 minutes when JWT_REFRESH_EXPIRES_IN is set back to 7d
  useEffect(() => {
    if (!accessToken) return;

    const SIX_MINUTES = 6 * 60 * 1000;
    const intervalId = setInterval(async () => {
      // Skip refresh and do not log out if the browser is offline
      if (!window.navigator.onLine) {
        console.warn("[AuthContext] Browser is offline, skipping token auto-refresh.");
        return;
      }

      const newToken = await silentRefresh();
      if (!newToken) {
        clearSession();
        navigate("/login?expired=true");
      }
    }, SIX_MINUTES);

    return () => clearInterval(intervalId);
  }, [accessToken, silentRefresh, clearSession, navigate]);

  // ── Proactively refresh token when user returns to a snoozed/background tab ──
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === "visible" && accessToken) {
        await silentRefresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, [accessToken, silentRefresh]);

  // ── Sync Logout across open browser tabs ───────────────────────────────────
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data === "logout") {
        clearSession();
        navigate("/login");
      } else if (event.data === "suspended") {
        clearSession();
        navigate("/login?error=suspended");
      }
    };
    authChannel.addEventListener("message", handleMessage);
    return () => authChannel.removeEventListener("message", handleMessage);
  }, [clearSession, navigate]);

  // ── Listen to Axios client token updates & session expiration ─────────────
  useEffect(() => {
    const handleTokenRefreshed = async (event) => {
      const newToken = event.detail;
      try {
        const data = await getMeService(newToken);
        setAccessToken(newToken);
        tokenRef.current = newToken;
        setUser(data.user);
      } catch (err) {
        console.error("Failed to fetch user after axios interceptor refresh:", err);
        clearSession();
        navigate("/login?expired=true");
      }
    };

    const handleSessionExpired = () => {
      clearSession();
      navigate("/login?expired=true");
    };

    const handleSessionSuspended = () => {
      clearSession();
      navigate("/login?error=suspended");
    };

    window.addEventListener("tokenRefreshed", handleTokenRefreshed);
    window.addEventListener("sessionExpired", handleSessionExpired);
    window.addEventListener("sessionSuspended", handleSessionSuspended);

    return () => {
      window.removeEventListener("tokenRefreshed", handleTokenRefreshed);
      window.removeEventListener("sessionExpired", handleSessionExpired);
      window.removeEventListener("sessionSuspended", handleSessionSuspended);
    };
  }, [clearSession, navigate]);

  // ── Public auth actions ────────────────────────────────────────────────────

  /**
   * Call after a successful login or resetPassword response.
   * Pass the accessToken from the JSON body.
   *
   * @param {string} token — the accessToken returned by Auth.service.js
   */
  const login = useCallback(async (token) => {
    await saveToken(token);
  }, [saveToken]);

  /** Triggers the confirmation modal */
  const logout = useCallback(() => {
    setShowLogoutModal(true);
  }, []);

  const confirmLogout = useCallback(async () => {
    setShowLogoutModal(false);
    try {
      await logoutService(accessToken);
    } catch {
      // ignore — clear local state regardless
    }
    clearSession();
    try {
      authChannel.postMessage("logout");
    } catch {
      // ignore
    }
    navigate("/login");
  }, [navigate, clearSession, accessToken]);

  // ── Derived helpers ────────────────────────────────────────────────────────

  /** Returns the current in-memory access token synchronously */
  const getToken = useCallback(() => tokenRef.current, []);

  const isAuthenticated = Boolean(accessToken);

  // ── Context value ──────────────────────────────────────────────────────────
  const value = {
    /** The raw JWT string, null when logged out */
    accessToken,
    /** Decoded user object fetched from /users/me, null when logged out */
    user,
    setUser,
    /** True while the initial bootstrap (silent refresh / URL token) is running */
    loading,
    /** True when a valid accessToken is in memory */
    isAuthenticated,
    /** Call with the accessToken from a login / resetPassword service response */
    login,
    /** Revokes the refresh cookie and clears all auth state */
    logout,
    clearSession,
    /** Returns the latest accessToken synchronously — safe to use in fetch calls */
    getToken,
    /** Manually trigger a silent token refresh (returns new token or null) */
    silentRefresh,
    /** The live socket connection client instance */
    socket,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <LogoutModal 
        isOpen={showLogoutModal} 
        onConfirm={confirmLogout} 
        onCancel={() => setShowLogoutModal(false)} 
      />
    </AuthContext.Provider>
  );
};



export default AuthContext;

const LogoutModal = ({ isOpen, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onCancel}
      />
      
      {/* Dialog Box */}
      <div className="relative w-full max-w-sm rounded-2xl border border-white/20 bg-white/80 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
        <div className="text-center space-y-4">
          {/* Warning Icon */}
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
            <AlertTriangle className="h-6 w-6" strokeWidth={2} />
          </div>
          
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-slate-950">Confirm Log Out</h3>
            <p className="text-sm text-slate-500">
              Are you sure you want to log out? You will need to sign in again to access your learning dashboard.
            </p>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button
              onClick={onCancel}
              className="flex-1 rounded-full border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 rounded-full bg-red-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-500/20 transition hover:bg-red-700 active:bg-red-800 cursor-pointer"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
