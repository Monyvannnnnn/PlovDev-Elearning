import React, { createContext, useContext, useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

const UploadContext = createContext(null);

export const useUpload = () => useContext(UploadContext);

// IndexedDB database functions for saving video files across page refreshes
const DB_NAME = "plovdev_uploads_db";
const STORE_NAME = "pending_files";

const openDb = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
};

const savePendingFile = async (lessonId, file) => {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(file, String(lessonId));
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error("IndexedDB save failed:", err);
  }
};

const getPendingFile = async (lessonId) => {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(String(lessonId));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error("IndexedDB fetch failed:", err);
    return null;
  }
};

const deletePendingFile = async (lessonId) => {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(String(lessonId));
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error("IndexedDB delete failed:", err);
  }
};

const clearPendingFiles = async () => {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error("IndexedDB clear failed:", err);
  }
};

export const UploadProvider = ({ children }) => {
  const [activeUpload, setActiveUpload] = useState(null); 
  // activeUpload: { courseId, courseTitle, progress, status, message, totalFiles, currentFileIndex }

  // Intercept tab closing or page refresh during active upload
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (activeUpload && activeUpload.status === "processing") {
        e.preventDefault();
        e.returnValue = "An upload is currently in progress. If you refresh or close this page, the upload will be cancelled. Are you sure you want to leave?";
        return e.returnValue;
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [activeUpload]);

  // Auto-resume active upload job on page load/mount
  useEffect(() => {
    const resumeActiveJob = async () => {
      try {
        const savedJob = localStorage.getItem("plovdev_active_upload_job");
        if (savedJob) {
          const jobMeta = JSON.parse(savedJob);
          if (jobMeta && jobMeta.filesMeta && jobMeta.filesMeta.length > 0) {
            const filesToUpload = [];
            for (const meta of jobMeta.filesMeta) {
              const fileObj = await getPendingFile(meta.lessonId);
              if (fileObj) {
                filesToUpload.push({
                  lessonId: meta.lessonId,
                  file: fileObj,
                  title: meta.title
                });
              }
            }

            if (filesToUpload.length > 0) {
              // Trigger the queue again automatically
              addUploadJob(jobMeta.courseId, jobMeta.courseTitle, filesToUpload, jobMeta.submitForReview);
            } else {
              // Clean up if files not found in database
              localStorage.removeItem("plovdev_active_upload_job");
              await clearPendingFiles();
            }
          }
        }
      } catch (err) {
        console.error("Failed to resume upload job:", err);
      }
    };

    resumeActiveJob();
  }, []);

  const addUploadJob = async (courseId, courseTitle, files, submitForReview) => {
    if (files.length === 0) {
      if (submitForReview) {
        try {
          await axiosClient.post(`/courses/${courseId}/submit`);
        } catch (err) {
          console.error("Failed to submit course:", err);
        }
      }
      return;
    }

    const job = {
      courseId,
      courseTitle,
      progress: 0,
      status: "processing",
      message: `Starting uploads (0 of ${files.length} complete)...`,
      totalFiles: files.length,
      currentFileIndex: 0
    };
    setActiveUpload(job);

    // Save job metadata to localStorage for auto-resume
    localStorage.setItem("plovdev_active_upload_job", JSON.stringify({
      courseId,
      courseTitle,
      submitForReview,
      filesMeta: files.map(item => ({ lessonId: item.lessonId, title: item.title }))
    }));

    // Save all video files to IndexedDB
    for (const item of files) {
      await savePendingFile(item.lessonId, item.file);
    }

    // Run the upload queue in the background (non-blocking)
    (async () => {
      let completed = 0;
      for (let i = 0; i < files.length; i++) {
        const item = files[i];
        
        setActiveUpload(prev => {
          if (!prev) return null;
          return {
            ...prev,
            currentFileIndex: i,
            message: `Uploading: "${item.title}" (${completed} of ${files.length} complete)...`
          };
        });

        const formData = new FormData();
        formData.append("video", item.file);

        try {
          await axiosClient.put(`/lesson/${item.lessonId}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
            onUploadProgress: (progressEvent) => {
              const filePercent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              // Cap current file progress at 99% until the server responds
              const cappedFilePercent = filePercent >= 100 ? 99 : filePercent;
              const overallPercent = Math.round(
                ((completed * 100) + cappedFilePercent) / files.length
              );
              setActiveUpload(prev => {
                if (!prev) return null;
                return {
                  ...prev,
                  progress: overallPercent,
                  message: cappedFilePercent === 99 
                    ? `Processing video: "${item.title}" (waiting for server)...`
                    : `Uploading: "${item.title}" (${completed} of ${files.length} complete)...`
                };
              });
            }
          });
          completed++;
          // Delete from IndexedDB upon success
          await deletePendingFile(item.lessonId);
        } catch (err) {
          console.error(`Failed to upload lesson ${item.lessonId}:`, err);
          setActiveUpload(prev => {
            if (!prev) return null;
            return {
              ...prev,
              status: "failed",
              message: `Failed to upload lesson "${item.title}".`
            };
          });
          localStorage.removeItem("plovdev_active_upload_job");
          await clearPendingFiles();
          return; // Stop queue on failure
        }
      }

      if (submitForReview) {
        setActiveUpload(prev => {
          if (!prev) return null;
          return {
            ...prev,
            message: "Submitting course for review..."
          };
        });
        try {
          await axiosClient.post(`/courses/${courseId}/submit`);
        } catch (err) {
          console.error("Failed to submit course:", err);
          setActiveUpload(prev => {
            if (!prev) return null;
            return {
              ...prev,
              status: "failed",
              message: "Failed to submit course for review."
            };
          });
          localStorage.removeItem("plovdev_active_upload_job");
          await clearPendingFiles();
          return;
        }
      }

      setActiveUpload(prev => {
        if (!prev) return null;
        return {
          ...prev,
          status: "done",
          progress: 100,
          message: submitForReview ? "Course submitted successfully! Admin notified." : "Draft saved successfully!"
        };
      });

      // Clear job metadata on success
      localStorage.removeItem("plovdev_active_upload_job");
      await clearPendingFiles();

      // Auto-dismiss after 6 seconds
      setTimeout(() => {
        setActiveUpload(null);
      }, 6000);

    })();
  };

  return (
    <UploadContext.Provider value={{ activeUpload, addUploadJob, setActiveUpload }}>
      {children}
      {activeUpload && (
        <div className="fixed bottom-6 right-6 z-[9999] bg-slate-900/95 backdrop-blur-md border border-slate-800 text-white rounded-2xl shadow-2xl p-4 w-80 animate-slide-in font-inter">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5">
              {activeUpload.status === "processing" && (
                <svg className="animate-spin h-5 w-5 text-yellow-400 shrink-0" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              )}
              {activeUpload.status === "done" && (
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
              )}
              {activeUpload.status === "failed" && (
                <div className="w-5 h-5 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              )}
              <span className="font-semibold text-sm truncate max-w-[190px]">{activeUpload.courseTitle}</span>
            </div>
            
            {(activeUpload.status === "done" || activeUpload.status === "failed") && (
              <button 
                onClick={() => setActiveUpload(null)}
                className="text-gray-400 hover:text-white transition-colors cursor-pointer border-none bg-transparent"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          
          <p className="text-xs text-gray-400 mb-3 font-medium line-clamp-2 min-h-[32px] leading-relaxed">
            {activeUpload.message}
          </p>

          <div className="space-y-1">
            <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden border border-gray-700">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  activeUpload.status === "failed" ? "bg-rose-500" : activeUpload.status === "done" ? "bg-emerald-500" : "bg-yellow-400"
                }`}
                style={{ width: `${activeUpload.progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-gray-500">
              <span>{activeUpload.status === "done" ? "Upload Completed" : activeUpload.status === "failed" ? "Upload Failed" : "Uploading Videos"}</span>
              <span>{activeUpload.progress}%</span>
            </div>
          </div>
        </div>
      )}
    </UploadContext.Provider>
  );
};
