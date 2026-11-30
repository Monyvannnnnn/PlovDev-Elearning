import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL?.trim() || "";
const BASE_URL = API_URL.endsWith("/api/v1")
  ? API_URL
  : `${API_URL}/api/v1`;

const axiosClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
  withCredentials: true,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Automatically delete Content-Type if sending FormData so the browser
    // can generate the correct multipart boundary.
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Keep track of refresh state to deduplicate concurrent requests
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor to handle 401s silently
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 403 (suspended/blocked)
    if (error.response?.status === 403 && 
        (error.response?.data?.message?.toLowerCase().includes('suspended') || 
         error.response?.data?.message?.toLowerCase().includes('blocked'))) {
      sessionStorage.removeItem('accessToken');
      window.dispatchEvent(new CustomEvent('sessionSuspended'));
      try {
        const authChannel = new BroadcastChannel("auth_channel");
        authChannel.postMessage("suspended");
      } catch (e) {
        console.error("BroadcastChannel message error:", e);
      }
      return Promise.reject(error);
    }

    // Check if error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Don't retry if request is for auth/login or auth/refreshtoken to avoid infinite loops
      if (
        originalRequest.url?.includes('/auth/login') ||
        originalRequest.url?.includes('/auth/refreshtoken')
      ) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      // If a refresh is already in progress, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      isRefreshing = true;

      try {
        const response = await fetch(`${BASE_URL}/auth/refreshtoken`, {
          method: 'POST',
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error('Refresh token expired');
        }

        const data = await response.json();
        const newToken = data.accessToken;

        if (!newToken) {
          throw new Error('No token returned from refresh');
        }

        sessionStorage.setItem('accessToken', newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        // Notify AuthContext to update the in-memory access token & user info
        window.dispatchEvent(new CustomEvent('tokenRefreshed', { detail: newToken }));

        processQueue(null, newToken);
        return axiosClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);

        // Check if the error is a temporary network connectivity issue (e.g., offline or Failed to fetch)
        const isNetworkError = !window.navigator.onLine || 
                               refreshError.message?.includes('Failed to fetch') || 
                               refreshError.name === 'TypeError';

        if (!isNetworkError) {
          // Perform clean logout ONLY if it's an authentication error (expired session)
          sessionStorage.removeItem('accessToken');
          
          // Notify AuthContext to log out this tab immediately
          window.dispatchEvent(new CustomEvent('sessionExpired'));

          // Post logout message to sync other browser tabs
          try {
            const authChannel = new BroadcastChannel("auth_channel");
            authChannel.postMessage("logout");
          } catch (e) {
            console.error("BroadcastChannel message error:", e);
          }
        } else {
          console.warn("Axios refresh token failed due to temporary network error, maintaining active session.");
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
