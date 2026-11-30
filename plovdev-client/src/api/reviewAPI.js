import axiosClient from './axiosClient';

const reviewAPI = {
  getCourseReviews: async (courseId) => {
    const response = await axiosClient.get(`/courses/${courseId}/reviews`);
    return response.data;
  },

  createReview: async (courseId, { rating, body }) => {
    const response = await axiosClient.post(`/courses/${courseId}/reviews`, { rating, body });
    return response.data;
  },

  updateReview: async (reviewId, { rating, body }) => {
    const response = await axiosClient.put(`/reviews/${reviewId}`, { rating, body });
    return response.data;
  },

  deleteReview: async (reviewId) => {
    const response = await axiosClient.delete(`/reviews/${reviewId}`);
    return response.data;
  }
};

export default reviewAPI;
