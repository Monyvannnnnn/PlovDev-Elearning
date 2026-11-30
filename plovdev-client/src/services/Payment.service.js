import axiosClient from "../api/axiosClient";

/**
 * Enrolls a student in a free course.
 * @param {number|string} courseId 
 * @returns {Promise<any>}
 */
export const enrollInFreeCourse = async (courseId) => {
  const response = await axiosClient.post("/enrollments/enroll", { courseId });
  return response.data;
};

/**
 * Initiates an ABA PayWay payment transaction on the backend.
 * @param {number|string} courseId 
 * @param {string} paymentOption (e.g. 'abapay')
 * @returns {Promise<any>}
 */
export const initiatePayment = async (courseId, paymentOption, cancelUrl, continueSuccessUrl) => {
  const response = await axiosClient.post("/payments/initiate", {
    courseId,
    payment_option: paymentOption,
    cancel_url: cancelUrl,
    continue_success_url: continueSuccessUrl,
  });
  return response.data;
};

/**
 * Checks the status of an active payment transaction.
 * @param {string} tranId 
 * @returns {Promise<any>}
 */
export const checkPaymentStatus = async (tranId) => {
  const response = await axiosClient.get(`/payments/check-status/${tranId}`);
  return response.data;
};
