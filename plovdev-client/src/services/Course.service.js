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
// Avoid duplicating /api/v1 if the environment variable already includes it
const BASE_URL = API_URL.endsWith("/api/v1")
  ? `${API_URL}/courses`
  : `${API_URL}/api/v1/courses`;

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const USER_URL = API_URL.endsWith("/api/v1")
  ? `${API_URL}/user`
  : `${API_URL}/api/v1/user`;

export const getAllCourses = async (params = {}) => {
  try {
    const url = new URL(BASE_URL, window.location.origin);
    
    let category = "";
    let categoryId = null;
    let search = "";
    let page = null;
    let limit = null;
    let sort = "";

    if (typeof params === "string") {
      category = params;
    } else if (params) {
      category = params.category || "";
      categoryId = params.categoryId || null;
      search = params.search || "";
      page = params.page || null;
      limit = params.limit || null;
      sort = params.sort || "";
    }
    
    if (category && category !== "All Courses") {
      url.searchParams.append("category", category);
    }
    if (categoryId) {
      url.searchParams.append("categoryId", categoryId);
    }
    if (search) {
      url.searchParams.append("search", search);
    }
    if (page) {
      url.searchParams.append("page", page);
    }
    if (limit) {
      url.searchParams.append("limit", limit);
    }
    if (sort) {
      url.searchParams.append("sort", sort);
    }
    
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
    }); 

    if (!response.ok) {
      throw new Error(`Failed to fetch courses: ${response.status}`);
    }

    const data = await response.json();
    console.log("courses data in service:", data);  
    return data ?? [];
  } catch (error) {   
    console.log("Error fetching courses:", error.message);
    return { courses: [] };
  }
};

export const getAllCategories = async () => {
  try {
    // Backend route is /api/v1/category (singular) — must match exactly
    const CATEGORIES_URL = API_URL.endsWith("/api/v1")
      ? `${API_URL}/category`
      : `${API_URL}/api/v1/category`;

    const response = await fetch(CATEGORIES_URL, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch categories: ${response.status}`);
    }

    const data = await response.json();
    console.log("categories data in service:", data);
    return data.categories || data || [];
  } catch (error) {
    console.error("Error fetching categories:", error.message);
    return [];
  }
};

export const getTeacherCourses = async () => {
  try {
    const response = await fetch(`${BASE_URL}/me`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch teacher courses: ${response.status}`);
    }

    const data = await response.json();
    return data ?? { courses: [] };
  } catch (error) {
    console.error("Error fetching teacher courses:", error.message);
    return { courses: [] };
  }
};

export const getTeacherCourseById = async (courseId) => {
  try {
    const response = await fetch(`${BASE_URL}/me/${courseId}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch teacher course details: ${response.status}`);
    }

    const data = await response.json();
    return data?.courses ?? null;
  } catch (error) {
    console.error("Error fetching teacher course details:", error.message);
    return null;
  }
};

export const getTeacherDashboardData = async () => {
  try {
    const response = await fetch(`${USER_URL}/teacher-dashboard`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch teacher dashboard stats: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching teacher dashboard stats:", error.message);
    return null;
  }
};

export const getMyCertificates = async () => {
  try {
    const headers = getAuthHeaders();
    
    // Endpoint 1: /certificates/me
    try {
      const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/certificates/me`, {
        method: "GET",
        headers,
      });
      if (response.ok) {
        const resJson = await response.json();
        const data = resJson.data || resJson.certificates || resJson;
        if (Array.isArray(data)) return data;
      }
    } catch (e) {
      console.warn("Fetch /certificates/me failed:", e.message);
    }

    // Endpoint 2: /certificates
    try {
      const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/certificates`, {
        method: "GET",
        headers,
      });
      if (response.ok) {
        const resJson = await response.json();
        const data = resJson.data || resJson.certificates || resJson;
        if (Array.isArray(data)) return data;
      }
    } catch (e) {
      console.warn("Fetch /certificates failed:", e.message);
    }

    // Endpoint 3: /user/certificates
    try {
      const response = await fetch(`${USER_URL}/certificates`, {
        method: "GET",
        headers,
      });
      if (response.ok) {
        const resJson = await response.json();
        const data = resJson.data || resJson.certificates || resJson;
        if (Array.isArray(data)) return data;
      }
    } catch (e) {
      console.warn("Fetch /user/certificates failed:", e.message);
    }

    // Endpoint 4: /enrollments/my-certificates
    try {
      const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/enrollments/my-certificates`, {
        method: "GET",
        headers,
      });
      if (response.ok) {
        const resJson = await response.json();
        const data = resJson.data || resJson.certificates || resJson;
        if (Array.isArray(data)) return data;
      }
    } catch (e) {
      console.warn("Fetch /enrollments/my-certificates failed:", e.message);
    }

    // Fallback: /teacher-dashboard
    const responseDash = await fetch(`${USER_URL}/teacher-dashboard`, {
      method: "GET",
      headers,
    });
    if (responseDash.ok) {
      const resJson = await responseDash.json();
      return resJson?.data?.certificates || resJson?.certificates || [];
    }
    return [];
  } catch (error) {
    console.error("Error in getMyCertificates:", error.message);
    return [];
  }
};

export const deleteCourse = async (courseId) => {
  try {
    const response = await fetch(`${BASE_URL}/${courseId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to delete course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting course:", error.message);
    throw error;
  }
};

export const getTeacherStudents = async () => {
  try {
    const response = await fetch(`${USER_URL}/teacher-students`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch teacher students: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching teacher students:", error.message);
    return [];
  }
};

export const getTeacherPayouts = async () => {
  try {
    const response = await fetch(`${USER_URL}/payouts`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch payouts: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching payouts:", error.message);
    return null;
  }
};

export const updatePayoutDetails = async (formData) => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${USER_URL}/payouts/details`, {
      method: "PUT",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "ngrok-skip-browser-warning": "true",
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to update payout details: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error("Error updating payout details:", error.message);
    throw error;
  }
};

export const getTeacherQuestions = async (status = "all") => {
  try {
    const url = new URL(`${USER_URL}/teacher-questions`, window.location.origin);
    if (status && status !== "all") {
      url.searchParams.append("status", status);
    }
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch questions: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching teacher questions:", error.message);
    return [];
  }
};

export const getQuestionThread = async (postId) => {
  try {
    const response = await fetch(`${USER_URL}/teacher-questions/${postId}?t=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch thread: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching question thread:", error.message);
    return null;
  }
};

export const replyToQuestion = async (postId, body) => {
  try {
    const response = await fetch(`${USER_URL}/teacher-questions/${postId}/replies`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ body }),
    });

    if (!response.ok) {
      throw new Error(`Failed to reply to question: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error replying to question:", error.message);
    throw error;
  }
};

export const deleteQuestionThread = async (postId) => {
  try {
    let response = await fetch(`${USER_URL}/teacher-questions/${postId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/qa/${postId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
    }

    if (!response.ok) {
      throw new Error(`Failed to delete question: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error("Error deleting question thread:", error.message);
    throw error;
  }
};

export const deleteQaReply = async (replyId, postId = null) => {
  const endpoints = [];
  const apiV1 = API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`;

  if (postId) {
    endpoints.push(`${USER_URL}/teacher-questions/${postId}/replies/${replyId}`);
    endpoints.push(`${apiV1}/qa/${postId}/replies/${replyId}`);
  }
  endpoints.push(`${USER_URL}/teacher-questions/replies/${replyId}`);
  endpoints.push(`${apiV1}/qa/replies/${replyId}`);
  endpoints.push(`${USER_URL}/teacher-questions/reply/${replyId}`);
  endpoints.push(`${apiV1}/qa/reply/${replyId}`);

  let lastStatus = 404;
  let lastError = null;

  for (const url of endpoints) {
    try {
      const response = await fetch(url, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const resJson = await response.json();
        return resJson;
      }
      lastStatus = response.status;
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(lastError?.message || `Failed to delete QA reply: status ${lastStatus}`);
};

export const updateQaReply = async (replyId, postId = null, text) => {
  const endpoints = [];
  const apiV1 = API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`;

  if (postId) {
    endpoints.push(`${USER_URL}/teacher-questions/${postId}/replies/${replyId}`);
    endpoints.push(`${apiV1}/qa/${postId}/replies/${replyId}`);
  }
  endpoints.push(`${USER_URL}/teacher-questions/replies/${replyId}`);
  endpoints.push(`${apiV1}/qa/replies/${replyId}`);

  let lastStatus = 404;
  let lastError = null;

  for (const url of endpoints) {
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text, body: text }),
      });
      if (response.ok) {
        const resJson = await response.json();
        return resJson;
      }
      lastStatus = response.status;
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(lastError?.message || `Failed to update QA reply: status ${lastStatus}`);
};

export const updateQaPost = async (postId, body) => {
  const endpoints = [];
  const apiV1 = API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`;

  endpoints.push(`${USER_URL}/teacher-questions/${postId}`);
  endpoints.push(`${apiV1}/qa/${postId}`);

  let lastStatus = 404;
  let lastError = null;

  for (const url of endpoints) {
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ body }),
      });
      if (response.ok) {
        const resJson = await response.json();
        return resJson;
      }
      lastStatus = response.status;
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(lastError?.message || `Failed to update QA post: status ${lastStatus}`);
};

export const getMyEnrolledCourses = async () => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/enrollments/my-courses`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch enrolled courses: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching enrolled courses:", error.message);
    return [];
  }
};

export const getFavoriteCoursesService = async () => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/favorites/courses`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorite courses: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching favorite courses:", error.message);
    return [];
  }
};

export const toggleFavoriteCourseService = async (courseId) => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/favorites/courses/${courseId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to toggle favorite: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error toggling favorite course:", error.message);
    throw error;
  }
};

export const getCategories = async () => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/category`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch categories: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data ?? [];
  } catch (error) {
    console.error("Error fetching categories:", error.message);
    return [];
  }
};

export const createCourseService = async (formData) => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/courses`, {
      method: "POST",
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to create course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating course:", error.message);
    throw error;
  }
};

export const updateCourseService = async (courseId, formData) => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/courses/${courseId}`, {
      method: "PUT",
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to update course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating course:", error.message);
    throw error;
  }
};

export const submitCourseForPublish = async (courseId) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/courses/${courseId}/submit`, {
      method: "POST",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to submit course: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error submitting course:", error.message);
    throw error;
  }
};

export const getCourseSections = async (courseId) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/course/${courseId}/sections`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch sections: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.sections ?? [];
  } catch (error) {
    console.error("Error fetching course sections:", error.message);
    return [];
  }
};

export const createSectionService = async (courseId, title) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/course/${courseId}/section`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ title }),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to create section: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating section:", error.message);
    throw error;
  }
};

export const updateSectionService = async (courseId, sectionId, title) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/course/${courseId}/section/${sectionId}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ title }),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to update section: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating section:", error.message);
    throw error;
  }
};

export const deleteSectionService = async (courseId, sectionId) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/course/${courseId}/section/${sectionId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to delete section: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting section:", error.message);
    throw error;
  }
};

export const createLessonService = async (sectionId, formData) => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/section/${sectionId}/lesson`, {
      method: "POST",
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to create lesson: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating lesson:", error.message);
    throw error;
  }
};

export const updateLessonService = async (lessonId, formData) => {
  try {
    const token = sessionStorage.getItem("accessToken");
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/lesson/${lessonId}`, {
      method: "PUT",
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to update lesson: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating lesson:", error.message);
    throw error;
  }
};

export const deleteLessonService = async (lessonId) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/lesson/${lessonId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to delete lesson: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting lesson:", error.message);
    throw error;
  }
};

export const createQuizService = async (courseId, title, sectionId) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/courses/${courseId}/quizzes`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ title, sectionId }),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to create quiz: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating quiz:", error.message);
    throw error;
  }
};

export const addQuizQuestionsService = async (quizId, questions) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/quizzes/${quizId}/questions`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ questions }),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.message ?? `Failed to add questions: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error adding quiz questions:", error.message);
    throw error;
  }
};

export const getLessonQaPosts = async (lessonId) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/lessons/${lessonId}/qa?t=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const errMsg = errJson.messageError || errJson.message || `Failed to fetch lesson Q&As: ${response.status}`;
      throw new Error(errMsg);
    }
    const resJson = await response.json();
    return resJson.data || [];
  } catch (error) {
    console.error("Error fetching lesson Q&As:", error.message);
    return [];
  }
};

export const createQaPost = async (lessonId, body) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/lessons/${lessonId}/qa`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ body }),
    });
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const errMsg = errJson.messageError || errJson.message || `Failed to create Q&A: ${response.status}`;
      throw new Error(errMsg);
    }
    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error creating Q&A:", error.message);
    throw error;
  }
};

export const createQaReply = async (postId, body) => {
  try {
    const response = await fetch(`${API_URL.endsWith("/api/v1") ? API_URL : `${API_URL}/api/v1`}/qa/${postId}/replies`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ body }),
    });
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const errMsg = errJson.messageError || errJson.message || `Failed to reply to Q&A: ${response.status}`;
      throw new Error(errMsg);
    }
    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error replying to Q&A:", error.message);
        throw error;
  }
};

export const getLandingPageData = async () => {
  try {
    const response = await fetch(`${BASE_URL}/landing`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch landing data: ${response.status}`);
    }

    const resJson = await response.json();
    return resJson.data;
  } catch (error) {
    console.error("Error fetching landing data:", error.message);
    return null;
  }
};