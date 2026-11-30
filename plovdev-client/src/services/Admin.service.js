import axiosClient from '../api/axiosClient';

const fetch = async (urlStr, options = {}) => {
  const url = urlStr.toString();
  let relativeUrl = url;
  
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsed = new URL(url);
      relativeUrl = parsed.pathname + parsed.search;
    } catch (e) {
      console.error("Failed to parse URL in custom fetch:", url, e);
    }
  }
  
  if (relativeUrl.startsWith('/api/v1')) {
    relativeUrl = relativeUrl.substring('/api/v1'.length);
  }
  
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };
  
  let data = options.body;
  if (data instanceof FormData) {
    delete headers['Content-Type'];
  }
  
  try {
    const config = {
      method,
      url: relativeUrl,
      headers,
      data,
    };
    const response = await axiosClient(config);
    return {
      ok: true,
      status: response.status,
      json: async () => response.data,
    };
  } catch (error) {
    if (error.response) {
      return {
        ok: false,
        status: error.response.status,
        json: async () => error.response.data,
      };
    }
    throw error;
  }
};

const API_URL = import.meta.env.VITE_API_BASE_URL?.trim() || "";
const BASE_URL = API_URL.endsWith("/api/v1")
  ? `${API_URL}/admin`
  : `${API_URL}/api/v1/admin`;

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const getAdminCourses = async (params = {}) => {
  try {
    const url = new URL(`${BASE_URL}/courses`, window.location.origin);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
        url.searchParams.append(key, params[key]);
      }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch admin courses: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching admin courses:", error.message);
    return { courses: [], stats: {}, error: error.message };
  }
};

export const approveCourse = async (courseId) => {
  try {
    const response = await fetch(`${BASE_URL}/courses/${courseId}/approve`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to approve course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error approving course:", error.message);
    throw error;
  }
};

export const rejectCourse = async (courseId, reason) => {
  try {
    const response = await fetch(`${BASE_URL}/courses/${courseId}/reject`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason }),
    });

    if (!response.ok) {
      throw new Error(`Failed to reject course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error rejecting course:", error.message);
    throw error;
  }
};

export const requestChangeCourse = async (courseId, reason) => {
  try {
    const response = await fetch(`${BASE_URL}/courses/${courseId}/request-change`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason }),
    });

    if (!response.ok) {
      throw new Error(`Failed to request changes for course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error requesting changes for course:", error.message);
    throw error;
  }
};

export const getAdminJobs = async (params = {}) => {
  try {
    const url = new URL(`${BASE_URL}/jobs`, window.location.origin);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
        url.searchParams.append(key, params[key]);
      }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch admin jobs: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching admin jobs:", error.message);
    return { jobs: [], stats: {}, error: error.message };
  }
};

export const approveJob = async (jobId) => {
  try {
    const response = await fetch(`${BASE_URL}/jobs/${jobId}/approve`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to approve job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error approving job:", error.message);
    throw error;
  }
};

export const rejectJob = async (jobId, reason) => {
  try {
    const response = await fetch(`${BASE_URL}/jobs/${jobId}/reject`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason }),
    });

    if (!response.ok) {
      throw new Error(`Failed to reject job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error rejecting job:", error.message);
    throw error;
  }
};

export const requestChangeJob = async (jobId, reason) => {
  try {
    const response = await fetch(`${BASE_URL}/jobs/${jobId}/request-change`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason }),
    });

    if (!response.ok) {
      throw new Error(`Failed to request changes for job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error requesting changes for job:", error.message);
    throw error;
  }
};

export const deleteJob = async (jobId) => {
  try {
    const response = await fetch(`${BASE_URL}/jobs/${jobId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to delete job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting job:", error.message);
    throw error;
  }
};

export const getAdminDashboardStats = async () => {
  try {
    const response = await fetch(`${BASE_URL}/dashboard`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch admin dashboard stats: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching admin dashboard stats:", error.message);
    return { stats: {}, lists: {}, error: error.message };
  }
};

export const getAdminUsers = async (params = {}) => {
  try {
    const url = new URL(`${BASE_URL}/users`, window.location.origin);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
        url.searchParams.append(key, params[key]);
      }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch admin users: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching admin users:", error.message);
    return { users: [], stats: {}, error: error.message };
  }
};

export const toggleBlockUser = async (userId) => {
  try {
    const response = await fetch(`${BASE_URL}/users/${userId}/block`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to toggle block status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error toggling block status:", error.message);
    throw error;
  }
};

export const deleteUser = async (userId) => {
  try {
    const response = await fetch(`${BASE_URL}/users/${userId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to delete user: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting user:", error.message);
    throw error;
  }
};

export const getAdminPayments = async (params = {}) => {
  try {
    const url = new URL(`${BASE_URL}/payments`, window.location.origin);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
        url.searchParams.append(key, params[key]);
      }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch admin payments: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching admin payments:", error.message);
    return { payments: [], error: error.message };
  }
};

export const getAdminPayouts = async (params = {}) => {
  try {
    const url = new URL(`${BASE_URL}/payouts`, window.location.origin);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
        url.searchParams.append(key, params[key]);
      }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch admin payouts: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching admin payouts:", error.message);
    return { payouts: [], stats: {}, error: error.message };
  }
};

export const approvePayout = async (payoutId, receiptFile, amountPaid) => {
  try {
    const formData = new FormData();
    if (receiptFile) {
      formData.append("receipt", receiptFile);
    }
    if (amountPaid !== undefined && amountPaid !== null) {
      formData.append("amountPaid", amountPaid);
    }
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${BASE_URL}/payouts/${payoutId}/approve`, {
      method: "PATCH",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to approve payout: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error approving payout:", error.message);
    throw error;
  }
};

export const rejectPayout = async (payoutId) => {
  try {
    const response = await fetch(`${BASE_URL}/payouts/${payoutId}/reject`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to reject payout: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error rejecting payout:", error.message);
    throw error;
  }
};

export const resetPayout = async (payoutId) => {
  try {
    const response = await fetch(`${BASE_URL}/payouts/${payoutId}/reset`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to reset payout: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error resetting payout:", error.message);
    throw error;
  }
};

export const refundPayment = async (paymentId) => {
  try {
    const response = await fetch(`${BASE_URL}/payments/${paymentId}/refund`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to refund payment: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error refunding payment:", error.message);
    throw error;
  }
};

export const getAdminUserById = async (userId) => {
  try {
    const response = await fetch(`${BASE_URL}/users/${userId}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch user details: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching user details:", error.message);
    throw error;
  }
};

export const getAdminCourseById = async (courseId) => {
  try {
    const response = await fetch(`${BASE_URL}/courses/${courseId}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch course details: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching course details:", error.message);
    throw error;
  }
};

export const approveInstructor = async (userId) => {
  try {
    const response = await fetch(`${BASE_URL}/users/${userId}/verify`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to approve instructor: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error approving instructor:", error.message);
    throw error;
  }
};

export const getWithdrawalSurveys = async () => {
  try {
    const response = await fetch(`${BASE_URL}/withdrawal-surveys`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch withdrawal surveys: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching withdrawal surveys:", error.message);
    throw error;
  }
};

export const purgeCourse = async (courseId) => {
  try {
    const response = await fetch(`${BASE_URL}/courses/${courseId}/purge`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to purge course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error purging course:", error.message);
    throw error;
  }
};

export const getAdminNotifications = async () => {
  try {
    const response = await fetch(`${BASE_URL}/notifications`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch notifications: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching notifications:", error.message);
    throw error;
  }
};

export const markAllNotificationsAsRead = async () => {
  try {
    const response = await fetch(`${BASE_URL}/notifications/read-all`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to mark all notifications as read: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error marking all notifications as read:", error.message);
    throw error;
  }
};

export const markNotificationAsRead = async (notificationId) => {
  try {
    const response = await fetch(`${BASE_URL}/notifications/${notificationId}/read`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to mark notification as read: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error marking notification as read:", error.message);
    throw error;
  }
};

