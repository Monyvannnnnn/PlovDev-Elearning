import { useEffect, useState, useRef } from "react";
import {
  UserCircle, ChevronLeft, Trash2, Copy, MoreVertical, Edit2, X
} from "lucide-react";
import { useNotification } from "../../context/NotificationContext";
import { getTeacherQuestions, getQuestionThread, replyToQuestion, deleteQuestionThread, getTeacherCourses, deleteQaReply, updateQaReply, updateQaPost } from "../../services/Course.service";
import { useAuth } from "../../hooks/useAuth";

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return "Unknown time";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  return `${diffDay}d ago`;
};

const formatMsgTime = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleString('en-US', { 
    weekday: 'short', 
    day: 'numeric', 
    month: 'short', 
    hour: 'numeric', 
    minute: '2-digit', 
    hour12: true 
  });
};

const sortMessagesChronologically = (messages) => {
  if (!messages || messages.length === 0) return [];
  return [...messages].sort((a, b) => {
    const dateA = new Date(a.createdAt);
    const dateB = new Date(b.createdAt);
    if (dateA - dateB !== 0) return dateA - dateB;
    if (a.isQuestion && !b.isQuestion) return -1;
    if (!a.isQuestion && b.isQuestion) return 1;
    return 0;
  });
};

export default function TeacherQA() {
  const { showAlert, showConfirm } = useNotification();
  const { socket, user } = useAuth();
  const [activeTab, setActiveTab] = useState("All Question");
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [answer, setAnswer] = useState("");
  const [questionsList, setQuestionsList] = useState([]);
  const [threadData, setThreadData] = useState(null);
  const [activeReplyPost, setActiveReplyPost] = useState(null);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const messagesEndRef = useRef(null);
  const [readStudents, setReadStudents] = useState({});
  const [teacherCourses, setTeacherCourses] = useState([]);
  const [activeDropdownMsgId, setActiveDropdownMsgId] = useState(null);
  const [activeSidebarMenuId, setActiveSidebarMenuId] = useState(null);
  const [clearedChatTimestamps, setClearedChatTimestamps] = useState({});
  const [hiddenMessageIds, setHiddenMessageIds] = useState([]);
  const [removeTextTarget, setRemoveTextTarget] = useState(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const longPressTimeoutRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    try {
      const stored = localStorage.getItem(`cleared_chats_${user.id}`);
      if (stored) {
        setClearedChatTimestamps(JSON.parse(stored));
      } else {
        setClearedChatTimestamps({});
      }
    } catch (err) {
      console.error("Failed to load cleared chats:", err);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    try {
      const stored = localStorage.getItem(`hidden_messages_${user.id}`);
      if (stored) {
        setHiddenMessageIds(JSON.parse(stored));
      } else {
        setHiddenMessageIds([]);
      }
    } catch (err) {
      console.error("Failed to load hidden messages:", err);
    }
  }, [user]);

  useEffect(() => {
    const handleGlobalClick = () => {
      setActiveSidebarMenuId(null);
    };
    window.addEventListener("click", handleGlobalClick);
    return () => {
      window.removeEventListener("click", handleGlobalClick);
    };
  }, []);

  const handleStartPress = (msgId) => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }
    longPressTimeoutRef.current = setTimeout(() => {
      setActiveDropdownMsgId(msgId);
    }, 600); // 600ms hold time
  };

  const handleEndPress = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
  };

  const handleCopyText = (text) => {
    navigator.clipboard.writeText(text);
    showAlert("Message text copied to clipboard!", "success");
  };

  const getMessageStorageId = (msg) => {
    if (!msg) return "";
    return `${msg.isQuestion ? "question" : "reply"}-${msg.id}`;
  };

  const questionsListRef = useRef(questionsList);
  useEffect(() => {
    questionsListRef.current = questionsList;
  }, [questionsList]);

  const selectedStudentIdRef = useRef(selectedStudentId);
  useEffect(() => {
    selectedStudentIdRef.current = selectedStudentId;
  }, [selectedStudentId]);

  const activeReplyPostRef = useRef(activeReplyPost);
  useEffect(() => {
    activeReplyPostRef.current = activeReplyPost;
  }, [activeReplyPost]);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const data = await getTeacherCourses();
        const list = data?.courses || data || [];
        if (Array.isArray(list)) {
          setTeacherCourses(list);
        } else if (list && Array.isArray(list.courses)) {
          setTeacherCourses(list.courses);
        }
      } catch (err) {
        console.error("Failed to fetch teacher courses:", err);
      }
    };
    fetchCourses();
  }, []);

  const getCourseName = (q) => {
    if (!q) return "";
    
    // 1. Try direct course title_en or title if populated with a string
    let title = q.course?.title_en || q.course?.title;
    if (title && title.trim() !== "") return title;
    
    // 2. Try matching using course ID against teacher courses list
    const targetCourseId = q.course?.id || q.courseId || q.lesson?.courseId;
    if (targetCourseId && teacherCourses.length > 0) {
      const matched = teacherCourses.find(c => String(c.id) === String(targetCourseId));
      if (matched) {
        const matchedTitle = matched.title_en || matched.title;
        if (matchedTitle && matchedTitle.trim() !== "") return matchedTitle;
      }
    }
    
    // 3. Try traversing teacher courses syllabus using lessonId fallback
    const targetLessonId = q.lessonId || q.lesson?.id;
    if (targetLessonId && teacherCourses.length > 0) {
      for (const c of teacherCourses) {
        const sections = c.sections || [];
        for (const sec of sections) {
          const lessons = sec.lessons || [];
          const matchedLesson = lessons.find(l => String(l.id) === String(targetLessonId));
          if (matchedLesson) {
            const matchedTitle = c.title_en || c.title;
            if (matchedTitle && matchedTitle.trim() !== "") return matchedTitle;
          }
        }
      }
    }

    // 4. Try lesson's course title_en or title
    title = q.lesson?.course?.title_en || q.lesson?.course?.title;
    if (title && title.trim() !== "") return title;

    // 5. Try lesson's section's course title_en or title
    title = q.lesson?.section?.course?.title_en || q.lesson?.section?.course?.title;
    if (title && title.trim() !== "") return title;
    
    return "";
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [threadData?.messages?.length, selectedStudentId]);

  useEffect(() => {
    if (!selectedStudentId) return;
    setReadStudents(prev => {
      if (prev[selectedStudentId] === true) return prev;
      return {
        ...prev,
        [selectedStudentId]: true
      };
    });
  }, [selectedStudentId]);



  // Fetch Q&A questions list once on mount
  useEffect(() => {
    const fetchList = async () => {
      try {
        const data = await getTeacherQuestions("all");
        setQuestionsList(data || []);
      } catch (err) {
        console.error("Error fetching questions list:", err);
      } finally {
        setLoadingQuestions(false);
      }
    };

    fetchList();
  }, []);

  // Fetch selected student's threads once when selectedStudentId changes
  useEffect(() => {
    if (!selectedStudentId) {
      setThreadData(null);
      return;
    }

    const fetchStudentThreads = async () => {
      try {
        const studentQs = questionsList.filter(q => String(q.student?.id || q.userId) === String(selectedStudentId));
        if (studentQs.length === 0) return;
        
        // Fetch Q&A threads for all questions in parallel
        const threads = await Promise.all(studentQs.map(q => getQuestionThread(q.id).catch(() => null)));
        
        // Sort studentQs chronologically to find the latest question
        const sortedStudentQs = [...studentQs].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        const latestQ = sortedStudentQs[sortedStudentQs.length - 1];
        if (latestQ) {
          setActiveReplyPost({
            id: latestQ.id,
            courseName: getCourseName(latestQ),
            lessonTitle: latestQ.lesson?.title || "Lesson",
            course: latestQ.course,
            lesson: latestQ.lesson
          });
        }

        // Combine all messages thread by thread
        const allMessages = [];
        sortedStudentQs.forEach(q => {
          const thread = threads.find(t => t && String(t.post?.id || t.id || t.postId) === String(q.id));
          
          // Add the question itself as a message
          allMessages.push({
            id: `q-${q.id}`,
            body: q.body,
            createdAt: q.createdAt,
            course: q.course,
            lesson: q.lesson,
            user: q.student || { fullName: "Student" },
            isQuestion: true,
            postId: q.id
          });
          
          // Add replies for this question, sorted chronologically
          const replies = thread ? (thread.replies || []) : [];
          const sortedReplies = [...replies].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
          sortedReplies.forEach(reply => {
            allMessages.push({
              ...reply,
              course: q.course,
              lesson: q.lesson,
              postId: q.id
            });
          });
        });
        
        // Filter messages by clearedDate
        const clearedAt = clearedChatTimestamps[selectedStudentId];
        const clearedDate = clearedAt ? new Date(clearedAt) : null;
        const filteredMessages = clearedDate
          ? allMessages.filter(m => new Date(m.createdAt) > clearedDate)
          : allMessages;

        // Set combined thread data
        setThreadData({
          studentId: selectedStudentId,
          messages: sortMessagesChronologically(filteredMessages),
          latestQuestionId: latestQ ? latestQ.id : studentQs[studentQs.length - 1].id
        });

        // Update the questionsList with the fetched replies so that groupedThreads computes correct latestMessage IDs
        setQuestionsList(prev => {
          return prev.map(q => {
            const thread = threads.find(t => t && String(t.post?.id || t.id || t.postId) === String(q.id));
            if (thread) {
              const replies = thread.replies || [];
              const lastReply = replies.length > 0 ? replies[replies.length - 1] : null;
              return {
                ...q,
                replies: replies,
                lastReply: lastReply || q.lastReply
              };
            }
            return q;
          });
        });
      } catch (err) {
        console.error("Error fetching student threads:", err);
      }
    };

    fetchStudentThreads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudentId]);

  useEffect(() => {
    if (!user || !socket) return;

    const joinTeacherRoom = () => {
      socket.emit("join-teacher", user.id);
    };

    joinTeacherRoom();
    socket.on("connect", joinTeacherRoom);

    const handleNewQuestion = (newQuestion) => {
      const studentId = newQuestion.student?.id || newQuestion.userId;
      if (studentId) {
        setReadStudents(prev => ({
          ...prev,
          [studentId]: false
        }));
      }

      if (String(studentId) === String(selectedStudentIdRef.current)) {
        setActiveReplyPost({
          id: newQuestion.id,
          courseName: getCourseName(newQuestion),
          lessonTitle: newQuestion.lesson?.title || "Lesson",
          course: newQuestion.course,
          lesson: newQuestion.lesson
        });
        setTimeout(() => {
          const element = document.getElementById(`msg-bubble-q-${newQuestion.id}`);
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 150);
      }

      setQuestionsList(prev => {
        if (prev.some(q => String(q.id) === String(newQuestion.id))) return prev;
        return [newQuestion, ...prev];
      });

      setThreadData(prev => {
        if (!prev) return prev;
        const studentId = newQuestion.student?.id || newQuestion.userId;
        if (String(studentId) !== String(prev.studentId)) return prev;
        
        if (prev.messages.some(m => String(m.id) === `q-${newQuestion.id}`)) return prev;
        
        const questionMsg = {
          id: `q-${newQuestion.id}`,
          body: newQuestion.body,
          createdAt: newQuestion.createdAt,
          course: newQuestion.course,
          lesson: newQuestion.lesson,
          user: newQuestion.student || { fullName: "Student" },
          isQuestion: true,
          postId: newQuestion.id
        };
        
        return {
          ...prev,
          messages: sortMessagesChronologically([...prev.messages, questionMsg]),
          latestQuestionId: newQuestion.id
        };
      });
    };

    const handleNewReply = (newReply) => {
      const targetQuestion = questionsListRef.current.find(q => String(q.id) === String(newReply.postId));
      const studentId = targetQuestion ? (targetQuestion.student?.id || targetQuestion.userId) : null;
      
      const isTeacherReply = studentId 
        ? String(newReply.userId || newReply.user?.id) !== String(studentId)
        : (String(newReply.userId || newReply.user?.id) === String(user?.id) || 
           newReply.role === "teacher" || 
           newReply.user?.role === "teacher" || 
           newReply.role === "instructor" || 
           newReply.user?.role === "instructor" || 
           newReply.role === "admin" || 
           newReply.user?.role === "admin");

      if (!isTeacherReply && studentId) {
        setReadStudents(prev => ({
          ...prev,
          [studentId]: false
        }));

        if (String(studentId) === String(selectedStudentIdRef.current)) {
          if (targetQuestion) {
            setActiveReplyPost({
              id: targetQuestion.id,
              courseName: getCourseName(targetQuestion),
              lessonTitle: targetQuestion.lesson?.title || "Lesson",
              course: targetQuestion.course,
              lesson: targetQuestion.lesson
            });
          }
          setTimeout(() => {
            const element = document.getElementById(`msg-bubble-${newReply.id}`);
            if (element) {
              element.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          }, 150);
        }
      }

      const enrichedReply = { ...newReply };
      if (isTeacherReply) {
        if (!enrichedReply.user) {
          enrichedReply.user = {
            id: enrichedReply.userId,
            fullName: "Instructor",
            role: "teacher"
          };
        } else if (!enrichedReply.user.role) {
          enrichedReply.user = { ...enrichedReply.user, role: "teacher" };
        }
        if (!enrichedReply.role) {
          enrichedReply.role = "teacher";
        }
      } else {
        if (!enrichedReply.user && targetQuestion) {
          enrichedReply.user = {
            id: enrichedReply.userId,
            fullName: targetQuestion.student?.fullName || "Student",
            role: "user",
            profileUrl: targetQuestion.student?.profileUrl || targetQuestion.student?.userProfile?.profileUrl || null
          };
        }
      }

      setQuestionsList(prev => {
        const target = prev.find(q => String(q.id) === String(enrichedReply.postId));
        if (!target) return prev;
        const isStudentReply = !isTeacherReply;
        const updated = {
          ...target,
          replies: target.replies ? [...target.replies, enrichedReply] : [enrichedReply],
          repliesCount: (target.repliesCount || 0) + 1,
          is_answered: isStudentReply ? false : target.is_answered,
          updatedAt: enrichedReply.createdAt || new Date().toISOString(),
          lastReply: enrichedReply
        };
        const others = prev.filter(q => String(q.id) !== String(enrichedReply.postId));
        return [updated, ...others];
      });

      setThreadData(prev => {
        if (!prev) return prev;
        
        const belongsToCurrentThread = prev.messages.some(msg => {
          const qId = String(msg.id).startsWith("q-") ? String(msg.id).substring(2) : msg.postId;
          return String(qId) === String(enrichedReply.postId);
        });
        if (!belongsToCurrentThread) return prev;
        
        const hasReal = prev.messages.some(m => String(m.id) === String(enrichedReply.id));
        if (hasReal) return prev;

        const isMe = (user && String(enrichedReply.user?.id || enrichedReply.userId) === String(user.id)) ||
          enrichedReply.user?.role === "teacher" ||
          enrichedReply.user?.role === "instructor" ||
          enrichedReply.user?.role === "admin" ||
          enrichedReply.role === "teacher" ||
          enrichedReply.role === "instructor" ||
          enrichedReply.role === "admin";
        
        const parentMsg = prev.messages.find(msg => {
          const qId = String(msg.id).startsWith("q-") ? String(msg.id).substring(2) : msg.postId;
          return String(qId) === String(enrichedReply.postId);
        });

        const replyWithContext = {
          ...enrichedReply,
          course: parentMsg?.course,
          lesson: parentMsg?.lesson
        };

        let updatedMessages = [...prev.messages];
        if (isMe) {
          // Find if there is a temp message in the same thread
          const tempIdx = updatedMessages.findIndex(m => 
            String(m.id).startsWith("temp-") && 
            m.body === enrichedReply.body && 
            String(m.postId) === String(enrichedReply.postId)
          );
          if (tempIdx !== -1) {
            updatedMessages[tempIdx] = replyWithContext;
            return {
              ...prev,
              messages: updatedMessages
            };
          }
        }

        updatedMessages.push(replyWithContext);
        
        return {
          ...prev,
          messages: sortMessagesChronologically(updatedMessages)
        };
      });
    };

    const handleThreadDeleted = ({ postId }) => {
      setQuestionsList(prev => prev.filter(q => String(q.id) !== String(postId)));
      if (activeReplyPostRef.current && String(activeReplyPostRef.current.id) === String(postId)) {
        setSelectedStudentId(null);
        setActiveReplyPost(null);
        setThreadData(null);
      }
    };

    const handleReplyDeleted = (payload) => {
      const targetReplyId = payload?.replyId || payload?.id;
      const targetPostId = payload?.postId;
      if (!targetReplyId) return;

      setThreadData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: prev.messages.filter(m => String(m.id) !== String(targetReplyId))
        };
      });

      setQuestionsList(prev => {
        return prev.map(q => {
          if (!targetPostId || String(q.id) === String(targetPostId)) {
            const updatedRepliesCount = Math.max(0, (q.repliesCount || 1) - 1);
            return {
              ...q,
              repliesCount: updatedRepliesCount
            };
          }
          return q;
        });
      });
    };

    const handleReplyUpdated = (payload) => {
      console.log("TeacherQA socket: Received reply-updated/update-reply event with payload:", payload);
      const targetReplyId = payload?.replyId || payload?.id;
      const targetPostId = payload?.postId;
      const newText = payload?.text || payload?.body;
      if (!targetReplyId) return;

      setThreadData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: prev.messages.map(m => {
            if (String(m.id) === String(targetReplyId)) {
              return { ...m, body: newText };
            }
            return m;
          })
        };
      });

      setQuestionsList(prev => {
        return prev.map(q => {
          if (!targetPostId || String(q.id) === String(targetPostId)) {
            const replies = q.replies || [];
            return {
              ...q,
              replies: replies.map(r => {
                if (String(r.id) === String(targetReplyId)) {
                  return { ...r, body: newText };
                }
                return r;
              })
            };
          }
          return q;
        });
      });
    };

    const handleThreadUpdated = (payload) => {
      console.log("TeacherQA socket: Received thread-updated/update-thread event with payload:", payload);
      const targetPostId = payload?.postId;
      const newBody = payload?.body;
      if (!targetPostId) return;

      setThreadData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: prev.messages.map(m => {
            if (String(m.id) === `q-${targetPostId}`) {
              return { ...m, body: newBody };
            }
            return m;
          })
        };
      });

      setQuestionsList(prev => {
        return prev.map(q => {
          if (String(q.id) === String(targetPostId)) {
            return {
              ...q,
              body: newBody
            };
          }
          return q;
        });
      });
    };

    socket.on("new-question", handleNewQuestion);
    socket.on("new-reply", handleNewReply);
    socket.on("post-deleted", handleThreadDeleted);
    socket.on("thread-deleted", handleThreadDeleted);
    socket.on("reply-deleted", handleReplyDeleted);
    socket.on("delete-reply", handleReplyDeleted);
    socket.on("reply-updated", handleReplyUpdated);
    socket.on("update-reply", handleReplyUpdated);
    socket.on("thread-updated", handleThreadUpdated);
    socket.on("update-thread", handleThreadUpdated);

    return () => {
      socket.off("connect", joinTeacherRoom);
      socket.emit("leave-teacher", user.id);
      socket.off("new-question", handleNewQuestion);
      socket.off("new-reply", handleNewReply);
      socket.off("post-deleted", handleThreadDeleted);
      socket.off("thread-deleted", handleThreadDeleted);
      socket.off("reply-deleted", handleReplyDeleted);
      socket.off("delete-reply", handleReplyDeleted);
      socket.off("reply-updated", handleReplyUpdated);
      socket.off("update-reply", handleReplyUpdated);
      socket.off("thread-updated", handleThreadUpdated);
      socket.off("update-thread", handleThreadUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, socket]);
  useEffect(() => {
    const handleGlobalClick = () => {
      setActiveDropdownMsgId(null);
    };
    window.addEventListener("click", handleGlobalClick);
    return () => {
      window.removeEventListener("click", handleGlobalClick);
    };
  }, []);
  // Auto-join/leave thread rooms for all questions in the list to receive real-time reply updates
  useEffect(() => {
    if (!socket) return;

    const joinAllThreads = () => {
      if (questionsList.length === 0) return;
      questionsList.forEach(q => {
        socket.emit("join-thread", q.id);
      });
    };

    joinAllThreads();
    socket.on("connect", joinAllThreads);

    return () => {
      socket.off("connect", joinAllThreads);
      questionsList.forEach(q => {
        socket.emit("leave-thread", q.id);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionsList.map(q => q.id).sort().join(","), socket]);

  const handlePostAnswer = async () => {
    if (!selectedStudentId || !threadData || !activeReplyPost || !answer.trim()) return;

    const currentAnswer = answer.trim();

    if (editingMsgId) {
      setAnswer("");
      try {
        const isQuestion = String(editingMsgId).startsWith("q-");
        if (isQuestion) {
          const actualPostId = String(editingMsgId).substring(2);
          console.log("TeacherQA: calling updateQaPost", { actualPostId, currentAnswer });
          await updateQaPost(actualPostId, currentAnswer);
          console.log("TeacherQA: updateQaPost completed successfully");
          
          setThreadData(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              messages: prev.messages.map(m => {
                if (String(m.id) === String(editingMsgId)) {
                  return { ...m, body: currentAnswer };
                }
                return m;
              })
            };
          });

          setQuestionsList(prev => {
            return prev.map(q => {
              if (String(q.id) === String(actualPostId)) {
                return {
                  ...q,
                  body: currentAnswer
                };
              }
              return q;
            });
          });
        } else {
          const msgToEdit = threadData?.messages?.find(m => String(m.id) === String(editingMsgId));
          const actualPostId = msgToEdit ? msgToEdit.postId : activeReplyPost.id;

          console.log("TeacherQA: calling updateQaReply", { editingMsgId, actualPostId, currentAnswer });
          await updateQaReply(editingMsgId, actualPostId, currentAnswer);
          console.log("TeacherQA: updateQaReply completed successfully");
          
          setThreadData(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              messages: prev.messages.map(m => {
                if (String(m.id) === String(editingMsgId)) {
                  return { ...m, body: currentAnswer };
                }
                return m;
              })
            };
          });
        }

        setEditingMsgId(null);
        showAlert("Message successfully updated.", "success");
      } catch (err) {
        console.error("Failed to edit reply:", err);
        showAlert(err.message || "Failed to edit message.", "error");
        setAnswer(currentAnswer);
      }
      return;
    }

    setAnswer("");

    const tempId = `temp-${Date.now()}`;
    const tempReply = {
      id: tempId,
      body: currentAnswer,
      createdAt: new Date().toISOString(),
      postId: activeReplyPost.id,
      course: activeReplyPost.course,
      lesson: activeReplyPost.lesson,
      user: {
        id: user?.id,
        fullName: user?.fullName || "Instructor",
        role: user?.role || "teacher",
        profileUrl: user?.userProfile?.profileUrl || null
      }
    };

    setThreadData(prev => {
      if (!prev) return prev;
      
      const updatedMessages = sortMessagesChronologically([...(prev.messages || []), tempReply]);

      return {
        ...prev,
        messages: updatedMessages
      };
    });

    try {
      const newReply = await replyToQuestion(activeReplyPost.id, currentAnswer);
      
      const enrichedReply = { ...newReply };
      if (!enrichedReply.user) {
        enrichedReply.user = {
          id: user?.id,
          fullName: user?.fullName || "Instructor",
          role: user?.role || "teacher",
          profileUrl: user?.userProfile?.profileUrl || null
        };
      } else if (!enrichedReply.user.role) {
        enrichedReply.user.role = user?.role || "teacher";
      }
      if (!enrichedReply.role) {
        enrichedReply.role = user?.role || "teacher";
      }

      setThreadData(prev => {
        if (!prev) return prev;
        const hasReal = (prev.messages || []).some(m => String(m.id) === String(enrichedReply.id));
        let messages = prev.messages || [];
        if (hasReal) {
          messages = messages.filter(m => m.id !== tempId);
        } else {
          messages = messages.map(r => r.id === tempId ? {
            ...enrichedReply,
            course: activeReplyPost.course,
            lesson: activeReplyPost.lesson
          } : r);
        }
        const updated = sortMessagesChronologically(messages);
        return {
          ...prev,
          messages: updated
        };
      });

      setQuestionsList(prev => {
        const target = prev.find(q => q.id === activeReplyPost.id);
        if (!target) return prev;
        const updated = {
          ...target,
          replies: target.replies ? [...target.replies, enrichedReply] : [enrichedReply],
          is_answered: true,
          updatedAt: enrichedReply.createdAt || new Date().toISOString(),
          lastReply: enrichedReply
        };
        const others = prev.filter(q => q.id !== activeReplyPost.id);
        return [updated, ...others];
      });
    } catch (err) {
      console.error("Failed to post answer:", err);
      showAlert(err.message || "Failed to post answer.", "error");
      setThreadData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: (prev.messages || []).filter(m => m.id !== tempId)
        };
      });
      setAnswer(currentAnswer);
    }
  };

  const handleRemoveTextForMe = async (msg) => {
    if (!msg || !user) return;

    const storageId = getMessageStorageId(msg);
    if (!storageId) return;

    const updatedHidden = hiddenMessageIds.includes(storageId)
      ? hiddenMessageIds
      : [...hiddenMessageIds, storageId];

    setHiddenMessageIds(updatedHidden);
    localStorage.setItem(`hidden_messages_${user.id}`, JSON.stringify(updatedHidden));
    setRemoveTextTarget(null);
    showAlert("Text removed for you.", "success");
  };

  const handleRemoveTextForEveryone = async (msg) => {
    if (!msg) return;

    if (msg.isQuestion) {
      // It's the parent question, delete the whole thread
      const confirm = await showConfirm(
        "Are you sure you want to delete this question and all its replies? This action cannot be undone.",
        "danger"
      );
      if (!confirm) return;

      try {
        await deleteQuestionThread(msg.postId);
        setQuestionsList(prev => prev.filter(q => q.id !== msg.postId));
        setSelectedStudentId(null);
        setActiveReplyPost(null);
        setThreadData(null);
        setRemoveTextTarget(null);
        showAlert("Text removed for everyone.", "success");
      } catch (err) {
        console.error("Failed to delete question thread:", err);
        showAlert(err.message || "Failed to remove text for everyone.", "error");
      }
    } else {
      // It's a reply message, only delete this specific reply
      const confirm = await showConfirm(
        "Are you sure you want to delete this message? This action cannot be undone.",
        "danger"
      );
      if (!confirm) return;

      try {
        if (!String(msg.id).startsWith("temp-")) {
          await deleteQaReply(msg.id, msg.postId);
        }
        
        // Update thread messages state
        setThreadData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: prev.messages.filter(m => m.id !== msg.id)
          };
        });

        // Update questionsList
        setQuestionsList(prev => {
          return prev.map(q => {
            if (String(q.id) === String(msg.postId)) {
              const updatedRepliesCount = Math.max(0, (q.repliesCount || 1) - 1);
              
              // Find new last reply from threadData.messages excluding the one we just deleted
              const remainingRepliesForThisPost = threadData 
                ? threadData.messages.filter(
                    m => !m.isQuestion && String(m.postId) === String(msg.postId) && m.id !== msg.id
                  )
                : [];
              const newLastReply = remainingRepliesForThisPost.length > 0
                ? remainingRepliesForThisPost[remainingRepliesForThisPost.length - 1]
                : null;
              
              return {
                ...q,
                repliesCount: updatedRepliesCount,
                lastReply: newLastReply,
                updatedAt: newLastReply ? newLastReply.createdAt : q.createdAt
              };
            }
            return q;
          });
        });

        setRemoveTextTarget(null);
        showAlert("Text removed for everyone.", "success");
      } catch (err) {
        console.error("Failed to delete reply:", err);
        showAlert(err.message || "Failed to remove text for everyone.", "error");
      }
    }
  };

  const handleDeleteChatOnlySelf = async (targetStudentId) => {
    const studentIdToDelete = targetStudentId || selectedStudentId;
    if (!studentIdToDelete || !user) return;
    const confirm = await showConfirm(
      "Are you sure you want to remove the chat history for yourself? The messages will be cleared, but the student will remain in the chat list.",
      "warning"
    );
    if (!confirm) return;

    try {
      const now = new Date().toISOString();
      const updatedCleared = {
        ...clearedChatTimestamps,
        [studentIdToDelete]: now
      };
      setClearedChatTimestamps(updatedCleared);
      localStorage.setItem(`cleared_chats_${user.id}`, JSON.stringify(updatedCleared));
      
      // Clear selection messages if it was the selected one
      if (String(selectedStudentId) === String(studentIdToDelete)) {
        setThreadData(prev => prev ? { ...prev, messages: [] } : null);
      }
      showAlert("Chat history cleared successfully.", "success");
    } catch (err) {
      console.error("Failed to clear chat for self:", err);
      showAlert("Failed to clear chat.", "error");
    }
  };

  const handleDeleteChatForEveryone = async (targetStudentId) => {
    const studentIdToDelete = targetStudentId || selectedStudentId;
    if (!studentIdToDelete) return;

    const confirm = await showConfirm(
      "Are you sure you want to delete this chat for everyone? This will permanently delete all messages and replies from the database. This action cannot be undone.",
      "danger"
    );
    if (!confirm) return;

    try {
      // Find all questions associated with this studentId in questionsList
      const studentQuestions = questionsList.filter(q => {
        const qStudentId = q.student?.id || q.userId;
        return String(qStudentId) === String(studentIdToDelete);
      });

      // Delete all questions in parallel
      await Promise.all(studentQuestions.map(q => deleteQuestionThread(q.id)));

      // Remove from questionsList
      setQuestionsList(prev => prev.filter(q => {
        const qStudentId = q.student?.id || q.userId;
        return String(qStudentId) !== String(studentIdToDelete);
      }));

      // Clear selection if it was the selected one
      if (String(selectedStudentId) === String(studentIdToDelete)) {
        setSelectedStudentId(null);
        setThreadData(null);
        setActiveReplyPost(null);
      }
      showAlert("Chat successfully deleted for everyone.", "success");
    } catch (err) {
      console.error("Failed to delete chat for everyone:", err);
      showAlert("Failed to delete chat for everyone.", "error");
    }
  };

  // Group questionsList by student
  const groupedThreads = (() => {
    const groups = {};
    questionsList.forEach(q => {
      const studentId = q.student?.id || q.userId;
      if (!studentId) return;
      if (!groups[studentId]) {
        groups[studentId] = [];
      }
      groups[studentId].push(q);
    });

    const studentIdList = Object.keys(groups);
    return studentIdList.map(studentId => {
      const clearedAt = clearedChatTimestamps[studentId];
      const clearedDate = clearedAt ? new Date(clearedAt) : null;

      // Filter questions and replies by clearedDate
      let qs = groups[studentId].slice();
      if (clearedDate) {
        qs = qs.filter(q => new Date(q.createdAt) > clearedDate);
      }
      qs = qs.map(q => {
        const replies = q.replies || [];
        const filteredReplies = clearedDate
          ? replies.filter(r => new Date(r.createdAt) > clearedDate)
          : replies;
        const lastReply = filteredReplies.length > 0 ? filteredReplies[filteredReplies.length - 1] : null;
        return {
          ...q,
          replies: filteredReplies,
          lastReply
        };
      });

      qs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

      if (qs.length === 0) {
        return {
          studentId,
          student: groups[studentId][0].student,
          leadQuestion: null,
          latestQuestion: null,
          questions: [],
          latestMessageId: null,
          previewText: "No messages",
          updatedAt: new Date(0).toISOString(),
          isLatestFromStudent: false
        };
      }

      let latestMessage = qs[qs.length - 1];
      qs.forEach(q => {
        const replies = q.replies || [];
        const lastReply = q.lastReply || (replies.length > 0 ? replies[replies.length - 1] : null);
        if (lastReply && new Date(lastReply.createdAt) > new Date(latestMessage.createdAt || latestMessage.updatedAt)) {
          latestMessage = lastReply;
        }
      });

      const latestMessageId = latestMessage.postId ? latestMessage.id : `q-${latestMessage.id}`;
      const previewText = latestMessage.body;
      const updatedAt = latestMessage.createdAt || latestMessage.updatedAt || qs[qs.length - 1].createdAt;

      const isLatestFromStudent = (() => {
        if (!latestMessage.postId) return true;
        const isTeacher = 
          (user && String(latestMessage.userId || latestMessage.user?.id) === String(user.id)) ||
          latestMessage.role === "teacher" ||
          latestMessage.role === "instructor" ||
          latestMessage.role === "admin" ||
          latestMessage.user?.role === "teacher" ||
          latestMessage.user?.role === "instructor" ||
          latestMessage.user?.role === "admin" ||
          String(latestMessage.userId || latestMessage.user?.id) !== String(studentId);
        return !isTeacher;
      })();

      return {
        studentId,
        student: qs[0].student,
        leadQuestion: qs[0],
        latestQuestion: qs[qs.length - 1],
        questions: qs,
        latestMessageId,
        previewText,
        updatedAt,
        isLatestFromStudent
      };
    });
  })();

  const filtered =
    activeTab === "Unanswered"
      ? groupedThreads.filter((t) => {
          return t.isLatestFromStudent && !readStudents[t.studentId];
        })
      : groupedThreads;

  const sortedFiltered = filtered
    .slice()
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  const allCount = groupedThreads.length;
  const unansweredCount = groupedThreads.filter((t) => {
    return t.isLatestFromStudent && !readStudents[t.studentId];
  }).length;

  const tabs = [
    { label: "All Question", count: allCount, color: "bg-amber-400" },
    { label: "Unanswered", count: unansweredCount, color: "bg-red-400" },
  ];

  return (
    <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">
      
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner animate-entrance">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-jakarta">Student Q&amp;A</h1>
          <p className="text-xs text-slate-805 dark:text-slate-350 font-semibold mt-1">Answer questions and discuss lessons with enrolled students.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      <div className="flex flex-col flex-1">
        {/* Filter Tabs */}
        <div className="flex gap-3 my-2">
          {tabs.map((tab) => (
            <button
              key={tab.label}
              onClick={() => { setActiveTab(tab.label); setSelectedStudentId(null); setThreadData(null); setActiveReplyPost(null); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.label
                  ? "border-slate-300 bg-white shadow-sm text-slate-900"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
              }`}
            >
              {tab.label}
              <span className={`${tab.color} text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Question list / chat view */}
        <div className="flex flex-1 gap-0 mt-4">
          {/* Question List */}
          <div className={`border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm transition-all duration-300 ${
            selectedStudentId ? "hidden lg:block lg:w-20 lg:mr-4" : "w-full"
          }`}>
            {loadingQuestions && questionsList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-bold text-xs animate-pulse">
                Loading discussions...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-bold text-xs">
                No discussions found.
              </div>
            ) : (
              <div className="flex flex-col gap-0 divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
                {sortedFiltered.map((t) => {
                  const isUnread = t.isLatestFromStudent && !readStudents[t.studentId];
                  return (
                    <div
                      key={t.studentId}
                      onClick={() => {
                        setSelectedStudentId(t.studentId);
                        setReadStudents((prev) => ({
                          ...prev,
                          [t.studentId]: true
                        }));
                      }}
                      className={`w-full transition-all relative outline-none border-b border-slate-100 cursor-pointer flex ${
                        selectedStudentId ? "justify-center p-3" : "justify-between p-4 text-left items-start"
                      } ${
                        String(selectedStudentId) === String(t.studentId)
                          ? "bg-amber-50/40"
                          : isUnread
                          ? "bg-yellow-50/5 border-l-4 border-l-yellow-400"
                          : "bg-white hover:bg-slate-50/50"
                      }`}
                    >
                      <div className={`flex ${selectedStudentId ? "flex-col items-center" : "gap-3"} flex-1 min-w-0`}>
                        <div className="relative">
                          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5 overflow-hidden border border-slate-200">
                            {t.student?.profileUrl ? (
                              <img src={t.student.profileUrl} alt={t.student.fullName} className="w-full h-full object-cover" />
                            ) : (
                              <UserCircle size={22} className="text-gray-400" />
                            )}
                          </div>
                          {isUnread && selectedStudentId && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-yellow-500 border border-white animate-pulse" />
                          )}
                        </div>
                        {!selectedStudentId && (
                          <div className="flex-1 min-w-0 pr-4">
                            <p className="font-bold text-slate-800 text-sm flex items-center gap-1.5 truncate">
                              {t.student?.fullName || "Anonymous"}
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
                              )}
                            </p>
                            <p className="text-slate-400 text-[10px] mb-1 font-semibold truncate">{getCourseName(t.latestQuestion)}</p>
                            <p className={`text-xs line-clamp-2 leading-relaxed ${isUnread ? "font-extrabold text-slate-900" : "font-semibold text-slate-700"}`}>
                              {t.previewText}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5 font-semibold">
                              <span className="text-slate-400 text-[10px]">{formatTimeAgo(t.updatedAt)}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {!selectedStudentId && (
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveSidebarMenuId(prev => prev === t.studentId ? null : t.studentId);
                            }}
                            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-all cursor-pointer border-none bg-transparent"
                          >
                            <MoreVertical size={14} />
                          </button>

                          {activeSidebarMenuId === t.studentId && (
                            <div 
                              className="absolute right-full mr-1 -top-2 z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 min-w-[150px] animate-in fade-in zoom-in-95 duration-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveSidebarMenuId(null);
                                  handleDeleteChatOnlySelf(t.studentId);
                                }}
                                className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer font-sans"
                              >
                                <Trash2 size={11} className="text-slate-400" />
                                Remove for me
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveSidebarMenuId(null);
                                  handleDeleteChatForEveryone(t.studentId);
                                }}
                                className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer font-sans"
                              >
                                <Trash2 size={11} className="text-red-500" />
                                Remove for everyone
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Answer Panel */}
          <div className={`w-full flex-1 flex flex-col border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm ${
            !selectedStudentId ? "hidden lg:flex lg:items-center lg:justify-center lg:bg-slate-50/20" : "flex"
          }`}>
            {selectedStudentId && threadData ? (
              <>
                {/* Header */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => { setSelectedStudentId(null); setThreadData(null); setActiveReplyPost(null); }}
                    className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Back to questions"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden border border-slate-200">
                    {threadData.messages[0]?.user?.profileUrl || threadData.messages[0]?.user?.userProfile?.profileUrl ? (
                      <img src={threadData.messages[0]?.user?.profileUrl || threadData.messages[0]?.user?.userProfile?.profileUrl} alt={threadData.messages[0]?.user?.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <UserCircle size={22} className="text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm leading-tight">
                      {threadData.messages[0]?.user?.fullName || "Anonymous"}
                    </p>
                    <span className="text-slate-400 text-[10px] font-semibold">
                      {activeReplyPost?.courseName || "Student Discussion"}
                    </span>
                  </div>
                </div>

                {/* Message area */}
                <div className="flex-1 p-5 bg-slate-50/30 overflow-y-auto max-h-[50vh] min-h-[300px]">
                  {threadData.messages && threadData.messages.filter(msg => {
                    return !hiddenMessageIds.includes(getMessageStorageId(msg));
                  }).map((msg, index) => {
                    const msgSenderId = msg.user?.id || msg.userId;
                    const isMe = selectedStudentId && String(msgSenderId) === String(selectedStudentId)
                      ? false
                      : (user && String(msgSenderId) === String(user.id)) ||
                        msg.user?.role === "teacher" ||
                        msg.user?.role === "instructor" ||
                        msg.user?.role === "admin" ||
                        msg.role === "teacher" ||
                        msg.role === "instructor" ||
                        msg.role === "admin" ||
                        (selectedStudentId && String(msgSenderId) !== String(selectedStudentId));
                    
                    const prevMsg = index > 0 ? threadData.messages[index - 1] : null;
                    const showHeader = index === 0 || String(prevMsg?.postId) !== String(msg.postId);

                    return (
                      <div key={msg.id} id={`msg-bubble-${msg.id}`}>
                        {showHeader && (
                          <div className="flex items-center gap-2 my-4 text-[10px] text-slate-400 justify-center animate-entrance">
                            <div className="flex-1 border-t border-slate-200/60"></div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveReplyPost({
                                  id: msg.postId,
                                  courseName: getCourseName(msg),
                                  lessonTitle: msg.lesson?.title || "Lesson",
                                  course: msg.course,
                                  lesson: msg.lesson
                                });
                                const element = document.getElementById(`msg-bubble-${msg.id}`);
                                if (element) {
                                  element.scrollIntoView({ behavior: "smooth", block: "center" });
                                }
                              }}
                              className={`font-bold shrink-0 uppercase tracking-wider text-[9px] px-2.5 py-1 rounded-xl border transition-all cursor-pointer shadow-sm flex items-center gap-1.5 ${
                                activeReplyPost?.id === msg.postId
                                  ? "bg-yellow-400 text-slate-900 border-yellow-500 hover:bg-yellow-500"
                                  : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
                              }`}
                            >
                              {getCourseName(msg)}
                              {activeReplyPost?.id === msg.postId && (
                                <span className="text-[8px] px-1 bg-yellow-600 text-white rounded font-extrabold ml-1">
                                  Reply Target
                                </span>
                              )}
                            </button>
                            <div className="flex-1 border-t border-slate-200/60"></div>
                          </div>
                        )}
                         <div className={`mt-4 flex ${isMe ? "justify-end" : "justify-start"}`}>
                          <div 
                            onMouseDown={() => handleStartPress(msg.id)}
                            onMouseUp={handleEndPress}
                            onMouseLeave={handleEndPress}
                            onTouchStart={() => handleStartPress(msg.id)}
                            onTouchEnd={handleEndPress}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setActiveDropdownMsgId(msg.id);
                            }}
                            style={{ userSelect: "none", WebkitUserSelect: "none" }}
                            className={`relative rounded-2xl p-4 shadow-sm max-w-xl flex gap-3 transition-all duration-300 transform scale-100 cursor-pointer select-none hover:opacity-95 ${
                              isMe
                                ? "bg-slate-200 border border-slate-300/80 text-slate-800 animate-in slide-in-from-right-2 duration-300"
                                : "bg-slate-50 border border-slate-150 text-slate-700 animate-in slide-in-from-left-2 duration-300"
                            }`}
                          >
                            {!isMe && (
                              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden mt-0.5 border border-slate-200">
                                {msg.user?.profileUrl || msg.user?.userProfile?.profileUrl ? (
                                  <img src={msg.user?.profileUrl || msg.user?.userProfile?.profileUrl} alt={msg.user?.fullName} className="w-full h-full object-cover" />
                                ) : (
                                  <UserCircle size={16} className="text-gray-400" />
                                )}
                              </div>
                            )}
                            <div className="flex-1">
                              {!isMe && (
                                <p className="text-[10px] font-extrabold text-slate-500 mb-1">{msg.user?.fullName || "Student"}</p>
                              )}
                              <p className={`text-xs leading-relaxed ${isMe ? "font-bold text-slate-800 tracking-wide" : "font-semibold text-slate-700"}`}>{msg.body}</p>
                              <div className="flex items-center justify-end gap-1 mt-2 font-semibold">
                                <span className="text-slate-400 text-[10px]">{formatMsgTime(msg.createdAt)}</span>
                              </div>
                            </div>

                            {activeDropdownMsgId === msg.id && (
                              <div 
                                className={`absolute ${isMe ? 'right-full mr-2' : 'left-full ml-2'} top-2 z-50 bg-white/95 dark:bg-[#181818]/95 backdrop-blur-md border border-slate-150 dark:border-slate-800 rounded-xl shadow-lg p-1 min-w-[120px] animate-in fade-in zoom-in-95 duration-100`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDropdownMsgId(null);
                                    handleCopyText(msg.body);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                                >
                                  <Copy size={11} className="text-slate-400 dark:text-slate-500" />
                                  Copy Text
                                </button>
                                <div className="my-0.5 border-t border-slate-100 dark:border-slate-800/60" />
                                {isMe && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveDropdownMsgId(null);
                                        setEditingMsgId(msg.id);
                                        setAnswer(msg.body);
                                      }}
                                      className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                                    >
                                      <Edit2 size={11} className="text-slate-400 dark:text-slate-500" />
                                      Edit Text
                                    </button>
                                    <div className="my-0.5 border-t border-slate-100 dark:border-slate-800/60" />
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDropdownMsgId(null);
                                    setRemoveTextTarget(msg);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                                >
                                  <Trash2 size={11} className="text-red-500" />
                                  Remove Text
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                {/* Answer input area */}
                <div className="border-t border-slate-100 bg-white">
                  {editingMsgId && (
                    <div className="flex items-center justify-between bg-slate-100 px-4 py-2 border-b border-slate-200 text-[10px] text-slate-500 font-bold font-sans">
                      <span className="flex items-center gap-1.5">
                        <Edit2 size={11} className="text-yellow-500 animate-pulse" />
                        Editing message
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(null);
                          setAnswer("");
                        }}
                        className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer flex items-center justify-center p-0.5 rounded-full hover:bg-slate-200 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 gap-2">
                      <input
                        type="text"
                        placeholder={editingMsgId ? "Edit your answer..." : "Write your answer..."}
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handlePostAnswer();
                          }
                        }}
                        className="flex-1 bg-transparent text-xs text-slate-800 outline-none placeholder-slate-400 font-semibold"
                        autoFocus={!!editingMsgId}
                      />
                    </div>
                    <button
                      onClick={handlePostAnswer}
                      className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors whitespace-nowrap border-none cursor-pointer shadow-sm"
                    >
                      {editingMsgId ? "Save Answer" : "Post Answer"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center py-20 text-slate-400 font-bold text-xs uppercase tracking-wider">
                Select a discussion post to start chatting
              </div>
            )}
          </div>
        </div>
      </div>
      {removeTextTarget && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setRemoveTextTarget(null)}
          />
          <div className="relative w-full max-w-sm rounded-[24px] border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
                <Trash2 size={26} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Remove Text</h3>
              <p className="mt-2 text-sm font-medium text-slate-500 leading-relaxed">
                Choose how you want to remove this text.
              </p>
            </div>
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => handleRemoveTextForMe(removeTextTarget)}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition active:scale-[0.98] cursor-pointer"
              >
                Remove for me
              </button>
              <button
                type="button"
                onClick={() => handleRemoveTextForEveryone(removeTextTarget)}
                className="w-full rounded-xl bg-red-500 py-3 text-sm font-bold text-white shadow-md hover:bg-red-600 transition active:scale-[0.98] border-none cursor-pointer"
              >
                Remove for everyone
              </button>
              <button
                type="button"
                onClick={() => setRemoveTextTarget(null)}
                className="w-full rounded-xl border border-transparent bg-transparent py-2 text-xs font-bold text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
