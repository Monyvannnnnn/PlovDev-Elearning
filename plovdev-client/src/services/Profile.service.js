import axiosClient from '../api/axiosClient';

/**
 * GET /user/me/profile
 * Retrieves the current user's profile.
 * @param {string} [accessToken]
 * @returns {Promise<{ message: string, userProfile: object }>}
 */
export const getUserProfileService = async (accessToken) => {
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const res = await axiosClient.get('/user/me/profile', { headers });
  return res.data;
};

/**
 * PUT /user/me/profile
 * Updates (or creates) the current user's profile with multipart/form-data.
 * @param {FormData} formData
 * @param {string} [accessToken]
 * @returns {Promise<{ message: string, userProfile: object }>}
 */
export const updateUserProfileService = async (formData, accessToken) => {
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const res = await axiosClient.put('/user/me/profile', formData, { headers });
  return res.data;
};

/**
 * POST /user/me/deactivate-instructor
 * Deactivates the current user's instructor status.
 * @param {string} [accessToken]
 * @returns {Promise<{ message: string }>}
 */
export const deactivateInstructorService = async (accessToken) => {
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const res = await axiosClient.post('/user/me/deactivate-instructor', {}, { headers });
  return res.data;
};
