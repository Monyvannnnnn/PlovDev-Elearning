import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../api/axiosClient';

export const useCourseById = (id) => {
  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCourse = useCallback(async (isSilent = false) => {
    if (!id) return;
    try {
      if (!isSilent) setLoading(true);
      const res = await axiosClient.get(`/courses/${id}`);
      const data = res?.data;
      if (data?.course) {
        setCourse(data.course);
      }
      if (typeof data?.isEnrolled === 'boolean') {
        setIsEnrolled(data.isEnrolled);
      }
      setError(null);
      return data;
    } catch (err) {
      console.error("fetchCourse error:", err);
      setError(err?.response?.data?.message || err.message);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // Reset states when ID changes to avoid leaking previous course data
    setCourse(null);
    setIsEnrolled(false);
    setError(null);
    fetchCourse();
  }, [id, fetchCourse]);

  return { 
    course, 
    setCourse, 
    isEnrolled, 
    setIsEnrolled, 
    loading, 
    error, 
    refetch: fetchCourse 
  };
};

