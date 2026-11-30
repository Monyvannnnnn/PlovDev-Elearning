import { refreshTokenService } from "./Auth.service";

const API_URL = import.meta.env.VITE_API_BASE_URL?.trim() || "";
const BASE_URL = API_URL.endsWith("/api/v1")
  ? `${API_URL}/jobs`
  : `${API_URL}/api/v1/jobs`;

/**
 * Decodes the access token to check if it's expired.
 * If expired (or expiring in 5 seconds), it calls refreshTokenService to get a fresh token.
 */
const getValidToken = async () => {
  let token = sessionStorage.getItem("accessToken");
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiry = payload.exp * 1000;
    if (Date.now() >= expiry - 5000) { // Expired or expiring within 5 seconds
      const data = await refreshTokenService();
      if (data?.accessToken) {
        token = data.accessToken;
        sessionStorage.setItem("accessToken", token);
      }
    }
  } catch (e) {
    // Return the current token if decoding or refresh fails
  }
  return token;
};

export const getAllJobs = async (params = {}) => {
  try {
    const url = new URL(BASE_URL, window.location.origin);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
        url.searchParams.append(key, params[key]);
      }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch jobs: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data?.jobs ?? [];
  } catch (error) {
    console.error("Error fetching jobs:", error.message);
    return [];
  }
};

export const getFavoriteJobsService = async () => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/favorites/jobs`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorite jobs: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching favorite jobs:", error.message);
    return [];
  }
};

export const toggleFavoriteJobService = async (jobId) => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/favorites/jobs/${jobId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to toggle favorite job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error toggling favorite job:", error.message);
    throw error;
  }
};

export const createJobService = async (jobData) => {
  try {
    const token = await getValidToken();
    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(jobData),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to create job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating job:", error.message);
    throw error;
  }
};

export const getRecruiterJobsService = async () => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch recruiter jobs: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching recruiter jobs:", error.message);
    return [];
  }
};

export const deleteJobService = async (jobId) => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/${jobId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to delete job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting job:", error.message);
    throw error;
  }
};

export const updateJobService = async (jobId, jobData) => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/${jobId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(jobData),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to update job: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating job:", error.message);
    throw error;
  }
};

export const applyToJobService = async (jobId, applicationData) => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/${jobId}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(applicationData),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to submit application: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error submitting application:", error.message);
    throw error;
  }
};

export const getRecruiterApplicationsService = async () => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/applications`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch applications: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching applications:", error.message);
    return [];
  }
};

export const updateApplicationStatusService = async (applicationId, status) => {
  try {
    const token = await getValidToken();
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/applications/${applicationId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to update status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating application status:", error.message);
    throw error;
  }
};

export const getAppliedJobIdsService = async () => {
  try {
    const token = await getValidToken();
    if (!token) return [];
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/applied`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch applied job IDs: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching applied job IDs:", error.message);
    return [];
  }
};

export const submitJobCloseFeedbackService = async (feedbackData) => {
  try {
    const token = await getValidToken();
    if (!token) throw new Error("Authentication required.");
    
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/jobs/close-feedback`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(feedbackData)
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to submit feedback: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error submitting job close feedback:", error.message);
    throw error;
  }
};
