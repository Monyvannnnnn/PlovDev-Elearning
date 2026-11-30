import axiosClient from './axiosClient';

const courseAPI = {
  getCourseById: async (id) => {
    const response = await axiosClient.get(`/courses/${id}`);
    return {
      data: {
        course: response.data?.course
      }
    };
  }
};

export default courseAPI;
