import React, { useState, useEffect, useRef } from "react";
import { getLessonQaPosts, createQaPost, createQaReply, deleteQuestionThread, deleteQaReply, updateQaReply, updateQaPost } from "../../services/Course.service";
import { CheckCircle2, XCircle, ChevronRight, RotateCcw, Check, X, Copy, Trash2, MoreVertical, Edit2 } from "lucide-react";
import { TfiMedallAlt } from "react-icons/tfi";
import { useAuth } from "../../hooks/useAuth";
import { useNotification } from "../../context/NotificationContext";

// ─── Q&A DISCUSSION COMPONENT (formerly QuizForm) ───
const QuizForm = ({ selectedLesson, course, currentUser, navigate, showAlert, onCountChange, isCreator }) => {
  const { socket } = useAuth();
  const { showConfirm } = useNotification();
  const [qaPosts, setQaPosts] = useState([]);
  const [loadingQa, setLoadingQa] = useState(false);
  const [newQuestion, setNewQuestion] = useState("");
  const [submittingQuestion, setSubmittingQuestion] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [newReply, setNewReply] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [readReplyIds, setReadReplyIds] = useState({});
  const [activeSidebarMenuId, setActiveSidebarMenuId] = useState(null);
  const [clearedChatTimestamps, setClearedChatTimestamps] = useState({});
  const [activeDropdownMsgId, setActiveDropdownMsgId] = useState(null);
  const [hiddenMessageIds, setHiddenMessageIds] = useState([]);
  const [removeTextTarget, setRemoveTextTarget] = useState(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const longPressTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!currentUser) return;
    try {
      const stored = localStorage.getItem(`cleared_chats_${currentUser.id}`);
      if (stored) {
        setClearedChatTimestamps(JSON.parse(stored));
      } else {
        setClearedChatTimestamps({});
      }
    } catch (err) {
      console.error("Failed to load cleared chats:", err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    try {
      const stored = localStorage.getItem(`hidden_messages_${currentUser.id}`);
      if (stored) {
        setHiddenMessageIds(JSON.parse(stored));
      } else {
        setHiddenMessageIds([]);
      }
    } catch (err) {
      console.error("Failed to load hidden messages:", err);
    }
  }, [currentUser]);

  const getMessageStorageId = (msg) => {
    if (!msg) return "";
    return `${msg.isQuestion ? "question" : "reply"}-${msg.id}`;
  };

  useEffect(() => {
    const handleGlobalClick = () => {
      setActiveSidebarMenuId(null);
      setActiveDropdownMsgId(null);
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
    }, 600);
  };

  const handleEndPress = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
  };

  const handleCopyText = (text) => {
    navigator.clipboard.writeText(text);
    if (showAlert) showAlert("Message text copied to clipboard!", "success");
  };

  const handleRemoveTextForMe = async (msg) => {
    if (!msg || !currentUser) return;

    const storageId = getMessageStorageId(msg);
    if (!storageId) return;

    const updatedHidden = hiddenMessageIds.includes(storageId)
      ? hiddenMessageIds
      : [...hiddenMessageIds, storageId];

    setHiddenMessageIds(updatedHidden);
    localStorage.setItem(`hidden_messages_${currentUser.id}`, JSON.stringify(updatedHidden));
    setRemoveTextTarget(null);
    if (showAlert) showAlert("Text removed for you.", "success");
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
        setQaPosts(prev => prev.filter(p => String(p.id) !== String(msg.postId)));
        setSelectedStudentId(null);
        setRemoveTextTarget(null);
        if (showAlert) showAlert("Discussion thread and all replies successfully deleted.", "success");
      } catch (err) {
        console.error("Failed to delete question thread:", err);
        if (showAlert) showAlert(err.message || "Failed to delete question thread.", "error");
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
        
        // Update local qaPosts state (which propagates to groupedThreads)
        setQaPosts(prev => {
          return prev.map(p => {
            if (String(p.id) === String(msg.postId)) {
              const replies = p.replies || [];
              return {
                ...p,
                replies: replies.filter(r => String(r.id) !== String(msg.id))
              };
            }
            return p;
          });
        });

        setRemoveTextTarget(null);
        if (showAlert) showAlert("Message successfully deleted for everyone.", "success");
      } catch (err) {
        console.error("Failed to delete reply:", err);
        if (showAlert) showAlert(err.message || "Failed to delete message.", "error");
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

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

  useEffect(() => {
    if (onCountChange) {
      onCountChange(qaPosts.length);
    }
  }, [qaPosts.length, onCountChange]);

  useEffect(() => {
    if (!course) {
      setQaPosts([]);
      return;
    }

    const fetchQa = async () => {
      setLoadingQa(true);
      try {
        const allLessons = course.sections?.flatMap(sec => sec.lessons || []) || [];
        if (allLessons.length === 0) {
          setQaPosts([]);
          return;
        }

        const promises = allLessons.map(lesson => getLessonQaPosts(lesson.id).catch(() => []));
        const results = await Promise.all(promises);
        const combined = results.flat();
        setQaPosts(combined);
      } catch (err) {
        console.error("Error loading Q&A:", err);
      } finally {
        setLoadingQa(false);
      }
    };

    fetchQa();
  }, [course]);

  const groupedThreads = React.useMemo(() => {
    const groups = {};
    qaPosts.forEach(post => {
      const student = post.user || { id: post.userId, fullName: "Anonymous" };
      const studentId = student.id || post.userId || "anonymous";
      if (!groups[studentId]) {
        groups[studentId] = {
          student,
          studentId,
          posts: []
        };
      }
      groups[studentId].posts.push(post);
    });

    return Object.values(groups).map(group => {
      // Sort posts (questions) chronologically (oldest first)
      const sortedPosts = [...group.posts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      
      const allMessages = [];
      sortedPosts.forEach(post => {
        // Add the question itself as a message
        allMessages.push({
          id: `q-${post.id}`,
          body: post.body,
          createdAt: post.createdAt,
          course: post.course,
          lesson: post.lesson,
          user: post.user || { fullName: "Anonymous" },
          isQuestion: true,
          postId: post.id
        });
        
        // Add replies for this question, sorted chronologically
        const replies = post.replies || [];
        const sortedReplies = [...replies].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        sortedReplies.forEach(reply => {
          allMessages.push({
            ...reply,
            course: post.course,
            lesson: post.lesson,
            postId: post.id
          });
        });
      });

      // Filter messages by clearedChatTimestamp
      const clearedAt = clearedChatTimestamps[group.studentId];
      const filteredMessages = clearedAt
        ? allMessages.filter(m => new Date(m.createdAt) > new Date(clearedAt))
        : allMessages;

      const latestMsg = filteredMessages[filteredMessages.length - 1];
      const isAnswered = group.posts.some(p => p.is_answered);

      return {
        student: group.student,
        studentId: group.studentId,
        messages: filteredMessages,
        updatedAt: latestMsg ? latestMsg.createdAt : new Date(0).toISOString(),
        isAnswered,
        latestQuestionId: group.posts[group.posts.length - 1].id
      };
    }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [qaPosts, clearedChatTimestamps]);

  const activeThread = React.useMemo(() => {
    if (!selectedStudentId) return null;
    return groupedThreads.find(t => String(t.studentId) === String(selectedStudentId));
  }, [groupedThreads, selectedStudentId]);

  useEffect(() => {
    if (selectedStudentId && !activeThread) {
      setSelectedStudentId(null);
    }
  }, [selectedStudentId, activeThread]);

  useEffect(() => {
    scrollToBottom();
  }, [activeThread?.messages?.length, selectedStudentId]);

  useEffect(() => {
    if (!selectedStudentId || !activeThread) return;
    const messages = activeThread.messages || [];
    if (messages.length === 0) return;
    const latestMessage = messages[messages.length - 1];
    setReadReplyIds(prev => {
      if (prev[selectedStudentId] === latestMessage.id) return prev;
      return {
        ...prev,
        [selectedStudentId]: latestMessage.id
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudentId, activeThread?.messages?.length]);

  useEffect(() => {
    if (!selectedStudentId || !activeThread) return;

    const fetchLatestRepliesForStudent = async () => {
      try {
        const studentPosts = qaPosts.filter(p => {
          const sId = p.user?.id || p.userId;
          return String(sId) === String(selectedStudentId);
        });
        
        if (studentPosts.length === 0) return;
        
        await Promise.all(studentPosts.map(async (sp) => {
          const targetLessonId = sp.lessonId || sp.lesson?.id || selectedLesson?.id;
          if (!targetLessonId) return;
          const posts = await getLessonQaPosts(targetLessonId);
          const freshPost = posts.find(p => String(p.id) === String(sp.id));
          if (freshPost) {
            setQaPosts(prev => prev.map(p => String(p.id) === String(sp.id) ? { ...p, ...freshPost } : p));
          }
        }));
      } catch (err) {
        console.error("Error fetching latest Q&A replies:", err);
      }
    };

    fetchLatestRepliesForStudent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudentId]);

  useEffect(() => {
    if (!course || !socket) return;

    const joinAllLessons = () => {
      const allLessons = course.sections?.flatMap(sec => sec.lessons || []) || [];
      allLessons.forEach(lesson => {
        socket.emit("join-lesson", lesson.id);
      });
    };

    joinAllLessons();
    socket.on("connect", joinAllLessons);

    const handleNewPost = (newPost) => {
      setQaPosts(prev => {
        if (prev.some(p => String(p.id) === String(newPost.id))) return prev;
        return [newPost, ...prev];
      });
    };

    const handlePostDeleted = ({ postId }) => {
      setQaPosts(prev => prev.filter(p => String(p.id) !== String(postId)));
    };

    const handleNewReply = (newReply) => {
      setQaPosts(prev => {
        const target = prev.find(p => String(p.id) === String(newReply.postId));
        if (!target) return prev;
        const replies = target.replies || [];
        if (replies.some(r => String(r.id) === String(newReply.id))) return prev;
        
        const targetStudentId = target.userId || target.user?.id;
        const isInstructorReply = String(newReply.userId || newReply.user?.id) !== String(targetStudentId);
        
        const enrichedReply = { ...newReply };
        if (isInstructorReply) {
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
          if (!enrichedReply.user) {
            enrichedReply.user = {
              id: enrichedReply.userId,
              fullName: target.user?.fullName || "Student",
              role: "user",
              profileUrl: target.user?.profileUrl || target.user?.userProfile?.profileUrl || null
            };
          }
        }

        const updated = {
          ...target,
          replies: [...replies, enrichedReply],
          is_answered: isInstructorReply ? true : false,
          updatedAt: enrichedReply.createdAt || new Date().toISOString()
        };
        const others = prev.filter(p => String(p.id) !== String(enrichedReply.postId));
        return [updated, ...others];
      });
    };

    const handleThreadDeleted = ({ postId }) => {
      setQaPosts(prev => prev.filter(p => String(p.id) !== String(postId)));
    };

    const handleReplyDeleted = (payload) => {
      const targetReplyId = payload?.replyId || payload?.id;
      const targetPostId = payload?.postId;
      if (!targetReplyId) return;

      setQaPosts(prev => {
        return prev.map(p => {
          if (!targetPostId || String(p.id) === String(targetPostId)) {
            const replies = p.replies || [];
            return {
              ...p,
              replies: replies.filter(r => String(r.id) !== String(targetReplyId))
            };
          }
          return p;
        });
      });
    };

    const handleReplyUpdated = (payload) => {
      console.log("QuizForm socket: Received reply-updated/update-reply event with payload:", payload);
      const targetReplyId = payload?.replyId || payload?.id;
      const targetPostId = payload?.postId;
      const newText = payload?.text || payload?.body;
      if (!targetReplyId) return;

      setQaPosts(prev => {
        return prev.map(p => {
          if (!targetPostId || String(p.id) === String(targetPostId)) {
            const replies = p.replies || [];
            return {
              ...p,
              replies: replies.map(r => {
                if (String(r.id) === String(targetReplyId)) {
                  return { ...r, body: newText };
                }
                return r;
              })
            };
          }
          return p;
        });
      });
    };

    const handleThreadUpdated = (payload) => {
      console.log("QuizForm socket: Received thread-updated/update-thread event with payload:", payload);
      const targetPostId = payload?.postId;
      const newBody = payload?.body;
      if (!targetPostId) return;

      setQaPosts(prev => {
        return prev.map(p => {
          if (String(p.id) === String(targetPostId)) {
            return {
              ...p,
              body: newBody
            };
          }
          return p;
        });
      });
    };

    socket.on("new-post", handleNewPost);
    socket.on("post-deleted", handlePostDeleted);
    socket.on("new-reply", handleNewReply);
    socket.on("thread-deleted", handleThreadDeleted);
    socket.on("reply-deleted", handleReplyDeleted);
    socket.on("delete-reply", handleReplyDeleted);
    socket.on("reply-updated", handleReplyUpdated);
    socket.on("update-reply", handleReplyUpdated);
    socket.on("thread-updated", handleThreadUpdated);
    socket.on("update-thread", handleThreadUpdated);

    return () => {
      socket.off("connect", joinAllLessons);
      const allLessons = course.sections?.flatMap(sec => sec.lessons || []) || [];
      allLessons.forEach(lesson => {
        socket.emit("leave-lesson", lesson.id);
      });
      socket.off("new-post", handleNewPost);
      socket.off("post-deleted", handlePostDeleted);
      socket.off("new-reply", handleNewReply);
      socket.off("thread-deleted", handleThreadDeleted);
      socket.off("reply-deleted", handleReplyDeleted);
      socket.off("delete-reply", handleReplyDeleted);
      socket.off("reply-updated", handleReplyUpdated);
      socket.off("update-reply", handleReplyUpdated);
      socket.off("thread-updated", handleThreadUpdated);
      socket.off("update-thread", handleThreadUpdated);
    };
  }, [course, socket, currentUser]);

  // Auto-join/leave thread rooms for all posts in the current lesson Q&A list to receive real-time reply updates
  useEffect(() => {
    if (!socket) return;

    const joinAllThreads = () => {
      if (qaPosts.length === 0) return;
      qaPosts.forEach(post => {
        socket.emit("join-thread", post.id);
      });
    };

    joinAllThreads();
    socket.on("connect", joinAllThreads);

    return () => {
      socket.off("connect", joinAllThreads);
      qaPosts.forEach(post => {
        socket.emit("leave-thread", post.id);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qaPosts.map(p => p.id).sort().join(","), socket]);

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !selectedLesson) return;

    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      showAlert("Please log in first to use the Q&A section.", "warning");
      navigate("/login");
      return;
    }

    setSubmittingQuestion(true);
    try {
      // Check if current user already has an active thread in groupedThreads
      const myThread = groupedThreads.find(t => currentUser && String(t.studentId) === String(currentUser.id));
      if (myThread) {
        // Post as a reply to their latest question post instead of creating a new thread!
        const created = await createQaReply(myThread.latestQuestionId, newQuestion.trim());
        setQaPosts(prev => {
          return prev.map(p => {
            if (p.id === myThread.latestQuestionId) {
              const replies = p.replies || [];
              if (replies.some(r => r.id === created.id)) return p;
              return {
                ...p,
                replies: [...replies, created],
                updatedAt: created.createdAt || new Date().toISOString()
              };
            }
            return p;
          });
        });
        setNewQuestion("");
      } else {
        // Create a new Q&A post
        const created = await createQaPost(selectedLesson.id, newQuestion.trim());
        setQaPosts(prev => {
          if (prev.some(p => p.id === created.id)) return prev;
          return [created, ...prev];
        });
        setNewQuestion("");
      }
    } catch (err) {
      console.error("Failed to post question:", err);
      showAlert(err.message || "Failed to submit question.", "error");
    } finally {
      setSubmittingQuestion(false);
    }
  };

  const handleCreateReply = async (e) => {
    e.preventDefault();
    if (!newReply.trim() || !activeThread) return;

    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      showAlert("Please log in first to reply.", "warning");
      navigate("/login");
      return;
    }

    const currentText = newReply.trim();

    if (editingMsgId) {
      setNewReply("");
      setSubmittingReply(true);
      try {
        const isQuestion = String(editingMsgId).startsWith("q-");
        if (isQuestion) {
          const actualPostId = String(editingMsgId).substring(2);
          await updateQaPost(actualPostId, currentText);
          
          setQaPosts(prev => {
            return prev.map(p => {
              if (String(p.id) === String(actualPostId)) {
                return {
                  ...p,
                  body: currentText
                };
              }
              return p;
            });
          });
        } else {
          const sp = activeThread.messages.find(m => m.isQuestion);
          const actualPostId = sp ? sp.postId : activeThread.latestQuestionId;
          
          await updateQaReply(editingMsgId, actualPostId, currentText);
          
          setQaPosts(prev => {
            return prev.map(p => {
              if (String(p.id) === String(actualPostId)) {
                const replies = p.replies || [];
                return {
                  ...p,
                  replies: replies.map(r => {
                    if (String(r.id) === String(editingMsgId)) {
                      return { ...r, body: currentText };
                    }
                    return r;
                  })
                };
              }
              return p;
            });
          });
        }
        setEditingMsgId(null);
        showAlert("Message successfully updated.", "success");
      } catch (err) {
        console.error("Failed to edit reply:", err);
        showAlert(err.message || "Failed to edit message.", "error");
        setNewReply(currentText);
      } finally {
        setSubmittingReply(false);
      }
      return;
    }

    setSubmittingReply(true);
    try {
      const created = await createQaReply(activeThread.latestQuestionId, currentText);
      setQaPosts(prev => {
        return prev.map(p => {
          if (p.id === activeThread.latestQuestionId) {
            const replies = p.replies || [];
            if (replies.some(r => r.id === created.id)) return p;
            return {
              ...p,
              replies: [...replies, created],
              is_answered: false,
              updatedAt: created.createdAt || new Date().toISOString()
            };
          }
          return p;
        });
      });
      setNewReply("");
    } catch (err) {
      console.error("Failed to post reply:", err);
      showAlert(err.message || "Failed to submit reply.", "error");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleDeleteChatOnlySelf = async (targetStudentId) => {
    const studentIdToDelete = targetStudentId || selectedStudentId;
    if (!studentIdToDelete || !currentUser) return;
    const confirm = await showConfirm(
      "Are you sure you want to remove the chat history for yourself? The messages will be cleared, but the discussion will remain in the chat list.",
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
      localStorage.setItem(`cleared_chats_${currentUser.id}`, JSON.stringify(updatedCleared));
      
      // Clear selection if it was the selected one
      if (String(selectedStudentId) === String(studentIdToDelete)) {
        setSelectedStudentId(null);
      }
      if (showAlert) showAlert("Chat history cleared successfully.", "success");
    } catch (err) {
      console.error("Failed to clear chat for self:", err);
      if (showAlert) showAlert("Failed to clear chat.", "error");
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
      // Find all posts in the active thread. We can find them from qaPosts.
      const threadPosts = qaPosts.filter(p => {
        const pStudentId = p.user?.id || p.userId || "anonymous";
        return String(pStudentId) === String(studentIdToDelete);
      });
      
      // Delete all questions in parallel
      await Promise.all(threadPosts.map(p => deleteQuestionThread(p.id)));
      
      // Remove from qaPosts
      setQaPosts(prev => prev.filter(p => {
        const pStudentId = p.user?.id || p.userId || "anonymous";
        return String(pStudentId) !== String(studentIdToDelete);
      }));
      
      // Clear selection if it was the selected one
      if (String(selectedStudentId) === String(studentIdToDelete)) {
        setSelectedStudentId(null);
      }
      if (showAlert) showAlert("Chat successfully deleted for everyone.", "success");
    } catch (err) {
      console.error("Failed to delete chat for everyone:", err);
      if (showAlert) showAlert("Failed to delete chat for everyone.", "error");
    }
  };



  return (
    <div className="font-sans animate-in fade-in duration-200">
      {!selectedStudentId ? (
        <div>
          {/* Ask a question form */}
          {isCreator ? (
            <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs font-semibold text-slate-500 font-sans">
              You cannot ask questions on your own course.
            </div>
          ) : (
            <form onSubmit={handleCreateQuestion} className="mb-6 flex gap-3">
              <input
                type="text"
                placeholder="Ask a question about this lesson..."
                value={newQuestion}
                onChange={e => setNewQuestion(e.target.value)}
                className="flex-1 text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-yellow-400 bg-slate-50 font-sans"
              />
              <button
                type="submit"
                disabled={submittingQuestion || !newQuestion.trim()}
                className="px-5 py-2 bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 text-sm font-bold rounded-xl transition-colors shadow-sm cursor-pointer font-sans"
              >
                Ask
              </button>
            </form>
          )}

          {/* List of questions */}
          {loadingQa && groupedThreads.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-xs font-sans">Loading Q&As...</div>
          ) : groupedThreads.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-xs font-sans">No questions yet. Be the first to ask!</div>
          ) : (
            <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-1">
              {groupedThreads.map(thread => {
                const latestMsg = thread.messages[thread.messages.length - 1];
                const lastMessageId = latestMsg ? latestMsg.id : "original";
                const isMyThread = currentUser && String(thread.studentId) === String(currentUser.id);
                const isUnread = isMyThread && thread.isAnswered && (
                  selectedStudentId !== thread.studentId &&
                  readReplyIds[thread.studentId] !== lastMessageId
                );
                
                return (
                  <div
                    key={thread.studentId}
                    onClick={() => {
                      setSelectedStudentId(thread.studentId);
                    }}
                    className="p-4 border rounded-xl hover:bg-slate-50 transition-all cursor-pointer flex justify-between items-start border-slate-100 bg-slate-50/20 relative group"
                  >
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-xs shrink-0 overflow-hidden border border-slate-200">
                        {thread.student?.profileUrl || thread.student?.userProfile?.profileUrl ? (
                          <img src={thread.student.profileUrl || thread.student.userProfile.profileUrl} alt={thread.student.fullName} className="w-full h-full object-cover" />
                        ) : (
                          thread.student?.fullName?.charAt(0).toUpperCase() || "?"
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          {thread.student?.fullName || "Anonymous"}
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
                          )}
                        </p>
                        <p className={`text-sm mt-0.5 ${
                          isUnread
                            ? "font-extrabold text-slate-900"
                            : "font-semibold text-slate-800"
                        }`}>
                          {latestMsg ? latestMsg.body : "No messages"}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                          <span>{formatTimeAgo(thread.updatedAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSidebarMenuId(prev => prev === thread.studentId ? null : thread.studentId);
                        }}
                        className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-all cursor-pointer border-none bg-transparent"
                      >
                        <MoreVertical size={14} />
                      </button>

                      {activeSidebarMenuId === thread.studentId && (
                        <div 
                          className="absolute right-full mr-1 -top-2 z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 min-w-[150px] animate-in fade-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveSidebarMenuId(null);
                              handleDeleteChatOnlySelf(thread.studentId);
                            }}
                            className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer font-sans"
                          >
                            <Trash2 size={11} className="text-slate-400" />
                            Remove for me
                          </button>
                          {isMyThread && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveSidebarMenuId(null);
                                handleDeleteChatForEveryone(thread.studentId);
                              }}
                              className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer font-sans"
                            >
                              <Trash2 size={11} className="text-red-500" />
                              Remove for everyone
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeThread ? (
        <div>
          {/* Back to questions */}
          <button
            onClick={() => setSelectedStudentId(null)}
            className="mb-4 text-xs font-bold text-yellow-600 hover:text-yellow-700 flex items-center gap-1 cursor-pointer font-sans"
          >
            ← Back to Questions
          </button>

          {/* Chat Feed: Original Question + Replies */}
          <div className="flex flex-col gap-3 mb-4 max-h-[350px] overflow-y-auto pr-1">
            {activeThread.messages && activeThread.messages.filter(msg => {
              return !hiddenMessageIds.includes(getMessageStorageId(msg));
            }).map((msg) => {
              const isMe = currentUser && String(msg.user?.id || msg.userId) === String(currentUser.id);
              const isTeacher = msg.user?.role === "teacher" || msg.user?.role === "admin" || msg.user?.role === "instructor" ||
                msg.role === "teacher" || msg.role === "admin" || msg.role === "instructor" ||
                (activeThread && String(msg.user?.id || msg.userId) !== String(activeThread.studentId)) ||
                (course && (String(msg.user?.id || msg.userId) === String(course.teacherId) || String(msg.user?.id || msg.userId) === String(course.teacher?.id)));
              return (
                <div key={msg.id}>
                  <div className={`mt-4 flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div
                      id={`msg-bubble-${msg.id}`}
                      className={`rounded-2xl p-4 shadow-sm max-w-xl flex gap-3 transition-all duration-300 transform scale-100 hover:shadow-md relative cursor-pointer select-none ${
                        isMe
                          ? "bg-slate-200 border border-slate-300/80 text-slate-800 animate-in slide-in-from-right-2 duration-300"
                          : isTeacher
                          ? "bg-slate-50 border border-slate-150 text-slate-700 animate-in slide-in-from-left-2 duration-300"
                          : "bg-slate-50 border border-slate-150 text-slate-700 animate-in slide-in-from-left-2 duration-300"
                      }`}
                      onMouseDown={() => handleStartPress(msg.id)}
                      onMouseUp={handleEndPress}
                      onMouseLeave={handleEndPress}
                      onTouchStart={() => handleStartPress(msg.id)}
                      onTouchEnd={handleEndPress}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setActiveDropdownMsgId(msg.id);
                      }}
                    >
                      {!isMe && (
                        <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-[10px] shrink-0 overflow-hidden border border-slate-200 mt-0.5">
                          {msg.user?.profileUrl || msg.user?.userProfile?.profileUrl ? (
                            <img src={msg.user.profileUrl || msg.user.userProfile.profileUrl} alt={msg.user.fullName} className="w-full h-full object-cover" />
                          ) : (
                            msg.user?.fullName?.charAt(0).toUpperCase() || "?"
                          )}
                        </div>
                      )}
                      <div>
                        {!isMe && (
                          <p className={`text-[10px] font-bold mb-0.5 ${isTeacher ? "text-yellow-400" : "text-slate-500"}`}>
                            {msg.user?.fullName || (isTeacher ? "Instructor" : "Student")}
                          </p>
                        )}
                        <p className={`text-xs leading-relaxed font-sans ${isTeacher ? "font-bold text-slate-700 tracking-wide" : isMe ? "text-slate-800" : "font-semibold text-slate-700"}`}>{msg.body}</p>
                        <span className={`text-[8px] mt-1 block text-right text-slate-400`}>
                          {formatTimeAgo(msg.createdAt)}
                        </span>
                      </div>

                      {activeDropdownMsgId === msg.id && (
                        <div 
                          className={`absolute ${isMe ? 'right-full mr-2' : 'left-full ml-2'} top-2 z-50 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg p-1 min-w-[120px] animate-in fade-in zoom-in-95 duration-100`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDropdownMsgId(null);
                              handleCopyText(msg.body);
                            }}
                            className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100/70 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                          >
                            <Copy size={11} className="text-slate-400" />
                            Copy Text
                          </button>
                          <div className="my-0.5 border-t border-slate-100" />
                          {isMe && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveDropdownMsgId(null);
                                  setEditingMsgId(msg.id);
                                  setNewReply(msg.body);
                                }}
                                className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100/70 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                              >
                                <Edit2 size={11} className="text-slate-400" />
                                Edit Text
                              </button>
                              <div className="my-0.5 border-t border-slate-100" />
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDropdownMsgId(null);
                              setRemoveTextTarget(msg);
                            }}
                            className="w-full text-left px-2.5 py-1.5 text-[10px] font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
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

          {/* Reply Form */}
          <div className="flex flex-col gap-0">
            {editingMsgId && (
              <div className="flex items-center justify-between bg-slate-100 border border-slate-205 border-b-none px-4 py-2 rounded-t-xl text-[10px] text-slate-500 font-bold font-sans">
                <span className="flex items-center gap-1.5">
                  <Edit2 size={11} className="text-yellow-500 animate-pulse" />
                  Editing message
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMsgId(null);
                    setNewReply("");
                  }}
                  className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer flex items-center justify-center p-0.5 rounded-full hover:bg-slate-200 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            )}
              <form onSubmit={handleCreateReply} className="flex gap-2">
                <input
                  type="text"
                  placeholder={editingMsgId ? "Edit your reply..." : "Reply to this thread..."}
                  value={newReply}
                  onChange={e => setNewReply(e.target.value)}
                  className={`flex-1 text-sm border border-slate-200 ${editingMsgId ? 'rounded-b-xl border-t-none' : 'rounded-xl'} px-4 py-2.5 focus:outline-none focus:border-yellow-400 bg-slate-50 font-sans`}
                  autoFocus={!!editingMsgId}
                />
                <button
                  type="submit"
                  disabled={submittingReply || !newReply.trim()}
                  className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer font-sans"
                >
                  {editingMsgId ? "Save" : "Send"}
                </button>
              </form>
          </div>
        </div>
      ) : null}

      {removeTextTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
            <h3 className="text-sm font-extrabold text-slate-800 mb-2 font-sans">Remove Message</h3>
            <p className="text-xs text-slate-500 font-semibold mb-6 font-sans">
              Would you like to remove this message for yourself, or delete it permanently for everyone?
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleRemoveTextForMe(removeTextTarget)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors border-none cursor-pointer font-sans"
              >
                Remove for me
              </button>
              <button
                type="button"
                onClick={() => handleRemoveTextForEveryone(removeTextTarget)}
                className="w-full py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors border-none cursor-pointer font-sans"
              >
                Remove for everyone
              </button>
              <button
                type="button"
                onClick={() => setRemoveTextTarget(null)}
                className="w-full py-2.5 bg-transparent hover:bg-slate-50 text-slate-400 text-xs font-semibold rounded-xl transition-colors border-none cursor-pointer mt-1 font-sans"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizForm;

// ─── STUDENT SECTION QUIZ COMPONENT ───
export const SectionQuiz = ({ quiz, onComplete }) => {
  const [currentStep, setCurrentStep] = useState("intro"); // "intro", "questions", "result"
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionIndex: optionIndex }
  const [reviewIndex, setReviewIndex] = useState(0);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);

  const rawQuestions = quiz?.questions || [];
  const questions = rawQuestions.map((q) => {
    const hasCorrect = q.options?.some(o => o.isCorrect);
    if (!hasCorrect && q.options && q.options.length > 0) {
      return {
        ...q,
        options: q.options.map((opt, oIdx) => ({
          ...opt,
          isCorrect: oIdx === 0 // Fallback: first option is correct
        }))
      };
    }
    return q;
  });
  const handleStart = () => {
    setCurrentIndex(0);
    setSelectedAnswers({});
    setCurrentStep("questions");
    setReviewIndex(0);
    setIsAnswerChecked(false);
  };

  const handleSelectOption = (optIndex) => {
    const q = questions[currentIndex];
    const previousSelected = selectedAnswers[currentIndex];
    if (isAnswerChecked && previousSelected !== undefined && q.options[previousSelected]?.isCorrect) {
      return;
    }
    if (isAnswerChecked) {
      setIsAnswerChecked(false);
    }
    setSelectedAnswers(prev => ({
      ...prev,
      [currentIndex]: optIndex
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsAnswerChecked(false);
    } else {
      setCurrentStep("result");
      setReviewIndex(0);
      if (onComplete) {
        onComplete(calculateScore());
      }
    }
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, idx) => {
      const selectedOptIndex = selectedAnswers[idx];
      if (selectedOptIndex !== undefined && q.options[selectedOptIndex]?.isCorrect) {
        correct++;
      }
    });
    return correct;
  };

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center font-sans">
        <div className="h-16 w-16 text-slate-300 mb-4" />
        <h3 className="text-lg font-bold text-slate-805">No Questions Available</h3>
        <p className="text-xs text-slate-404 mt-1 max-w-xs leading-relaxed">
          The instructor has not added any questions to this section quiz yet. Check back later!
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto font-sans p-2">
      {/* ─── INTRO STATE ─── */}
      {currentStep === "intro" && (
        <div className="text-center py-10 px-6 flex flex-col items-center animate-in fade-in duration-200">
          <div className="w-16 h-16 bg-yellow-50 rounded-2xl flex items-center justify-center border border-yellow-100 shadow-sm mb-6">
            <TfiMedallAlt className="h-8 w-8 text-yellow-500" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">
            {quiz.title || "Quiz"}
          </h2>
          <p className="text-sm text-slate-500 mt-2 max-w-md leading-relaxed">
            Test your understanding of the concepts covered in this section. Complete the quiz to verify your knowledge.
          </p>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 w-full max-w-xs my-8 text-center mx-auto">
            <p className="text-xs font-bold text-slate-404 uppercase tracking-widest">Questions</p>
            <p className="text-lg font-extrabold text-slate-800 mt-1">{questions.length}</p>
          </div>

          <button
            onClick={handleStart}
            className="px-8 py-3.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 border border-yellow-300 font-extrabold rounded-xl shadow-lg shadow-yellow-100/50 hover:shadow-xl transition-all duration-200 cursor-pointer text-sm font-sans flex items-center gap-2"
          >
            Start Quiz
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* ─── QUESTIONS STATE ─── */}
      {currentStep === "questions" && (
        <div className="animate-in fade-in duration-200">
          {/* Progress bar */}
          <div className="flex justify-between items-center mb-4 text-xs font-bold text-slate-404 uppercase tracking-wider">
            <span>Question {currentIndex + 1} of {questions.length}</span>
            <span>{Math.round(((currentIndex + 1) / questions.length) * 100)}% Complete</span>
          </div>
          
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-6">
            <div 
              className="bg-yellow-400 h-full transition-all duration-300 rounded-full"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          {/* Question Text */}
          <h3 className="text-lg font-extrabold text-slate-805 mb-6 leading-snug">
            {questions[currentIndex]?.text}
          </h3>

          {/* Options */}
          <div className="space-y-3 mb-8">
            {questions[currentIndex]?.options?.map((opt, oIdx) => {
              const isSelected = selectedAnswers[currentIndex] === oIdx;
              const isCorrect = opt.isCorrect;
              
              const selectedOptIndex = selectedAnswers[currentIndex];
              const hasSelected = selectedOptIndex !== undefined;
              const isCurrentCorrect = hasSelected && questions[currentIndex]?.options?.[selectedOptIndex]?.isCorrect;

              let buttonClass = "border-slate-200 bg-white hover:border-slate-350 text-slate-705 hover:bg-slate-50/40";
              let ringClass = isSelected ? "border-yellow-400 bg-yellow-400 text-white" : "border-slate-300 bg-white";
              let innerCircle = isSelected ? <div className="w-2 h-2 rounded-full bg-white" /> : null;
              let badge = null;
              let isClickable = true;

              if (isAnswerChecked) {
                if (isCurrentCorrect) {
                  isClickable = false;
                  if (isSelected) {
                    buttonClass = "border-2 border-green-500 bg-green-50/40 text-green-950 font-bold shadow-sm";
                    ringClass = "border-green-500 bg-green-500 text-white";
                    innerCircle = <Check size={11} className="stroke-[3] text-white" />;
                    badge = (
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                        Correct
                      </span>
                    );
                  } else {
                    buttonClass = "border-slate-100 bg-white/70 text-slate-400 opacity-60 cursor-not-allowed";
                  }
                } else {
                  // Incorrect check
                  if (isSelected) {
                    buttonClass = "border-2 border-red-500 bg-red-50/40 text-red-955 font-bold shadow-sm";
                    ringClass = "border-red-500 bg-red-500 text-white";
                    innerCircle = <X size={11} className="stroke-[3] text-white" />;
                    badge = (
                      <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                        Try again <XCircle size={10} className="text-red-500 shrink-0" />
                      </span>
                    );
                  }
                }
              } else if (isSelected) {
                buttonClass = "border-yellow-400 bg-yellow-50/40 text-yellow-955 shadow-sm";
              }

              // Use question explanation if present, or generic fallbacks
              const questionExplanation = questions[currentIndex]?.explanation;
              const explanationText = questionExplanation || (isCorrect ? "Correct! Well done." : "That's not correct. Try another option!");

              return (
                <button
                  key={oIdx}
                  disabled={!isClickable}
                  onClick={() => handleSelectOption(oIdx)}
                  className={`w-full text-left p-4 rounded-xl border font-sans text-sm font-semibold transition-all duration-150 flex flex-col justify-between ${
                    isClickable ? "cursor-pointer" : ""
                  } ${buttonClass}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="pr-4">{opt.text}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {badge}
                      <div className={`w-5 h-5 rounded-full border flex-shrink-0 flex items-center justify-center transition-all ${ringClass}`}>
                        {innerCircle}
                      </div>
                    </div>
                  </div>
                  {isAnswerChecked && isSelected && (
                    <div className="mt-3 text-xs font-normal border-t border-slate-200/50 pt-2.5 text-slate-600 leading-relaxed w-full">
                      {explanationText}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Navigation */}
          <div className="flex justify-end pt-4 border-t border-slate-100">
            {isAnswerChecked && (selectedAnswers[currentIndex] !== undefined && questions[currentIndex]?.options?.[selectedAnswers[currentIndex]]?.isCorrect) ? (
              <button
                onClick={handleNext}
                className="px-6 py-3 bg-yellow-400 hover:bg-yellow-500 text-slate-950 text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <span>{currentIndex === questions.length - 1 ? "Finish Quiz" : "Next Question"}</span>
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                onClick={() => setIsAnswerChecked(true)}
                disabled={selectedAnswers[currentIndex] === undefined}
                className="px-6 py-3 bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-100 disabled:text-slate-405 disabled:cursor-not-allowed text-slate-950 text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <span>Check Answer</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── RESULT STATE ─── */}
      {currentStep === "result" && (
        <div className="animate-in fade-in duration-200 py-4">
          {/* Question Review (Single Question) */}
          {(() => {
            const q = questions[reviewIndex];
            const selectedOptIndex = selectedAnswers[reviewIndex];
            const selectedOpt = q?.options?.[selectedOptIndex];
            const isCorrect = selectedOpt?.isCorrect;

            return (
              <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white mb-8 shadow-sm">
                <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center text-xs font-bold text-slate-505 uppercase tracking-widest font-sans">
                  <span>Reviewing Answers</span>
                  <span>Question {reviewIndex + 1} of {questions.length}</span>
                </div>
                
                {q && (
                  <div className="p-6 space-y-4">
                    <div className="flex gap-2.5 items-start">
                      {isCorrect ? (
                        <CheckCircle2 size={18} className="text-green-500 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
                      )}
                      <div className="w-full">
                        <p className="text-sm font-extrabold text-slate-800 leading-snug font-sans">
                          {q.text}
                        </p>
                        
                        {/* Options List */}
                        <div className="mt-4 space-y-2.5">
                          {q.options?.map((opt, oIdx) => {
                            const isOptionSelected = selectedOptIndex === oIdx;
                            const isOptionCorrect = opt.isCorrect;
                            
                            let cardStyle = "border border-slate-200 bg-white text-slate-500 opacity-60";
                            let badgeStyle = "border-slate-200 bg-white";
                            let optionIcon = null;

                            if (isOptionCorrect) {
                              cardStyle = "border-2 border-green-500 bg-green-50 text-green-900 font-bold";
                              badgeStyle = "border-green-500 bg-green-500 text-white";
                              optionIcon = <Check size={11} className="stroke-[3]" />;
                            } else if (isOptionSelected) {
                              cardStyle = "border-2 border-red-500 bg-red-50 text-red-900 font-bold";
                              badgeStyle = "border-red-500 bg-red-500 text-white";
                              optionIcon = <X size={11} className="stroke-[3]" />;
                            }

                            return (
                              <div
                                key={oIdx}
                                className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all font-sans ${cardStyle}`}
                              >
                                <span>{opt.text}</span>
                                <div className={`w-4 h-4 rounded-full border flex-shrink-0 flex items-center justify-center ${badgeStyle}`}>
                                  {optionIcon}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Back and Next navigation buttons */}
                    <div className="flex justify-between items-center pt-4 border-t border-slate-100 mt-6">
                      <button
                        onClick={() => setReviewIndex(prev => Math.max(prev - 1, 0))}
                        disabled={reviewIndex === 0}
                        className="px-4 py-2 bg-yellow-50 hover:bg-yellow-100 text-yellow-950 border border-yellow-300 disabled:bg-slate-50 disabled:text-slate-305 disabled:border-slate-200 disabled:cursor-not-allowed text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 font-sans"
                      >
                        Back
                      </button>
                      
                      <span className="text-xs font-bold text-slate-400 font-sans">
                        {reviewIndex + 1} / {questions.length}
                      </span>

                      {reviewIndex === questions.length - 1 ? (
                        <button
                          onClick={() => {
                            setCurrentStep("intro");
                            setCurrentIndex(0);
                            setSelectedAnswers({});
                            setReviewIndex(0);
                          }}
                          className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-slate-950 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm font-sans"
                        >
                          Done
                        </button>
                      ) : (
                        <button
                          onClick={() => setReviewIndex(prev => Math.min(prev + 1, questions.length - 1))}
                          className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-slate-950 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm font-sans"
                        >
                          Next
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Restart */}
          <div className="flex justify-center pt-2">
            <button
              onClick={handleStart}
              className="px-6 py-3 bg-yellow-50 hover:bg-yellow-100 text-yellow-950 border border-yellow-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2"
            >
              <RotateCcw size={14} />
              Retake Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
