import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, GraduationCap, FileText, UserCheck, DollarSign, BookOpen } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import {
  getAdminNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead
} from '../../services/Admin.service';

const AdminNotificationBell = () => {
  const { socket, user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [shake, setShake] = useState(false);
  const dropdownRef = useRef(null);

  // Fetch initial notifications
  const loadNotifications = async () => {
    try {
      const data = await getAdminNotifications();
      setNotifications(data || []);
      setUnreadCount((data || []).filter(n => !n.is_read).length);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    }
  };

  useEffect(() => {
    loadNotifications();

    const handleUpdate = () => {
      loadNotifications();
    };
    window.addEventListener('admin_notifications_updated', handleUpdate);
    return () => window.removeEventListener('admin_notifications_updated', handleUpdate);
  }, []);

  // Listen for socket notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      setShake(true);

      // Trigger toast alert
      toast.info(
        <div className="flex flex-col">
          <span className="font-bold text-slate-800 dark:text-white">{notification.title}</span>
          <span className="text-sm text-slate-600 dark:text-slate-200">{notification.message}</span>
        </div>,
        {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          theme: "colored"
        }
      );

      // Stop shake animation after 1s
      setTimeout(() => {
        setShake(false);
      }, 1000);
    };

    socket.on("new_admin_notification", handleNewNotification);
    socket.on("new_user_notification", handleNewNotification);

    return () => {
      socket.off("new_admin_notification", handleNewNotification);
      socket.off("new_user_notification", handleNewNotification);
    };
  }, [socket]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event('admin_notifications_updated'));
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const handleNotificationClick = async (notif) => {
    setDropdownOpen(false);

    // Mark as read if not already read
    if (!notif.is_read) {
      try {
        await markNotificationAsRead(notif.id);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
        window.dispatchEvent(new Event('admin_notifications_updated'));
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }

    // Redirect to corresponding page based on title/message context
    const title = notif.title.toLowerCase();
    if (title.includes("q&a") || title.includes("reply") || title.includes("question")) {
      if (notif.courseId) {
        if (notif.course?.teacherId === user?.id) {
          navigate('/instructor/q&a');
        } else {
          navigate(`/course/${notif.courseId}/preview?tab=qa`);
        }
      } else {
        navigate('/courses');
      }
    } else if (title.includes("review")) {
      // New Course Review — go to the course detail page scrolled to reviews
      if (notif.courseId) {
        navigate(`/courses/${notif.courseId}?tab=reviews`);
      } else {
        navigate('/instructor/mycourse');
      }
    } else if (title.includes("enrollment")) {
      let studentName = notif.user?.fullName || notif.user?.userName || "";
      const match = notif.message.match(/^(.*?) has enrolled in/);
      if (match) {
        studentName = match[1];
      }
      const isTeacherNotification = notif.message.includes("your course");
      if (isTeacherNotification) {
        navigate(`/instructor/student?search=${encodeURIComponent(studentName)}`);
      } else if (user?.role === 'admin') {
        navigate(`/admin/payments?search=${encodeURIComponent(studentName)}`);
      } else {
        navigate(`/instructor/student?search=${encodeURIComponent(studentName)}`);
      }
    } else if (title.includes("course")) {
      if (user?.role === 'admin') {
        if (notif.courseId) {
          navigate(`/admin/courses/${notif.courseId}/review`);
        } else {
          navigate('/admin/courses');
        }
      } else {
        if (title.includes("change") || title.includes("request")) {
          navigate('/instructor/mycourse?tab=request-change');
        } else if (title.includes("approve")) {
          navigate('/instructor/mycourse?tab=published');
        } else if (title.includes("reject")) {
          navigate('/instructor/mycourse?tab=rejected');
        } else {
          navigate('/instructor/mycourse');
        }
      }
    } else if (title.includes("instructor") || title.includes("apply")) {
      if (user?.role === 'admin') {
        if (notif.userId) {
          navigate(`/admin/users/${notif.userId}`);
        } else {
          navigate('/admin/users');
        }
      } else {
        navigate('/courses');
      }
    } else if (title.includes("job")) {
      const isApplication = title.includes("apply") || title.includes("application");
      const isRecruiterNotification = title.includes("approved") ||
        title.includes("reject") ||
        title.includes("change") ||
        title.includes("expired") ||
        isApplication;

      if (isApplication) {
        const match = notif.message.match(/^(.*?) has applied/);
        const candidateName = match ? match[1] : '';
        navigate(`/recruiter/candidates?search=${encodeURIComponent(candidateName)}`);
      } else if (isRecruiterNotification) {
        navigate('/recruiter/jobs');
      } else if (user?.role === 'admin') {
        const match = notif.message.match(/"([^"]+)"/);
        const jobTitle = match ? match[1] : '';
        navigate(`/admin/jobs?search=${encodeURIComponent(jobTitle)}&tab=pending`);
      } else {
        navigate('/recruiter/jobs');
      }
    } else if (title.includes("payout")) {
      if (user?.role === 'admin') {
        let teacherName = notif.user?.fullName || notif.user?.userName || "";
        if (!teacherName) {
          const match = notif.message.match(/for instructor (.*?)\.?$/);
          if (match) teacherName = match[1];
        }
        navigate(`/admin/payouts?search=${encodeURIComponent(teacherName)}`);
      } else {
        navigate('/instructor/payout');
      }
    } else {
      navigate(user?.role === 'admin' ? '/admin/notifications' : '/courses');
    }
  };

  const getNotificationIcon = (title) => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes("q&a") || lowerTitle.includes("reply") || lowerTitle.includes("question")) return <BookOpen className="w-5 h-5 text-yellow-500" />;
    if (lowerTitle.includes("review")) return <span className="text-amber-500 text-base leading-none">★</span>;
    if (lowerTitle.includes("enrollment")) return <GraduationCap className="w-5 h-5 text-emerald-500" />;
    if (lowerTitle.includes("course")) return <BookOpen className="w-5 h-5 text-yellow-500" />;
    if (lowerTitle.includes("instructor") || lowerTitle.includes("apply")) return <UserCheck className="w-5 h-5 text-blue-500" />;
    if (lowerTitle.includes("job")) return <FileText className="w-5 h-5 text-purple-500" />;
    if (lowerTitle.includes("payout")) return <DollarSign className="w-5 h-5 text-amber-600" />;
    return <Bell className="w-5 h-5 text-slate-500" />;
  };

  const timeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Shake animation custom CSS rules */}
      <style>{`
        @keyframes shake {
          0% { transform: rotate(0); }
          15% { transform: rotate(15deg); }
          30% { transform: rotate(-15deg); }
          45% { transform: rotate(10deg); }
          60% { transform: rotate(-10deg); }
          75% { transform: rotate(5deg); }
          90% { transform: rotate(-5deg); }
          100% { transform: rotate(0); }
        }
        .bell-shake {
          animation: shake 0.6s ease-in-out;
        }
      `}</style>

      {/* Bell Trigger Button */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="group relative p-2 rounded-full text-slate-650 dark:text-slate-300 transition-all duration-200 cursor-pointer outline-none border-none bg-transparent"
        aria-label="View notifications"
      >
        <Bell className={`w-[26px] h-[26px] ${shake ? 'bell-shake' : ''} group-hover:text-yellow-500 dark:group-hover:text-yellow-400 transition-colors duration-200`} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white px-1 leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown Container */}
      {dropdownOpen && (
        <div className="absolute right-0 sm:right-0 top-full sm:top-full mt-3 max-sm:fixed max-sm:top-[65px] max-sm:left-4 max-sm:right-4 max-sm:w-auto w-80 sm:w-96 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl p-2 shadow-2xl z-[70] flex flex-col scale-100 animate-in fade-in zoom-in-95 duration-200">

          {/* Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100/85 dark:border-slate-800/60">
            <h3 className="font-bold text-slate-800 dark:text-white text-base">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 bg-transparent border-none cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          {/* List Content */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100/75 dark:divide-slate-800/60">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Bell className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
                <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">No notifications yet</p>
                <p className="text-xs text-slate-400/80 dark:text-slate-500/60">We'll alert you here when new actions are submitted.</p>
              </div>
            ) : (
              notifications.slice(0, 5).map(notif => (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`flex items-start gap-3.5 p-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-all duration-150 cursor-pointer relative group rounded-xl ${!notif.is_read ? 'bg-slate-50/30 dark:bg-slate-900/20' : ''
                    }`}
                >
                  {/* Left Icon with subtle circular background */}
                  <div className="flex-shrink-0 p-2 rounded-xl bg-slate-100/60 dark:bg-slate-800/40 group-hover:bg-white dark:group-hover:bg-slate-900 transition-colors duration-150">
                    {getNotificationIcon(notif.title)}
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <p className={`text-sm leading-tight text-slate-900 dark:text-slate-100 truncate ${!notif.is_read ? 'font-bold' : 'font-medium'}`}>
                        {notif.title}
                      </p>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0 mt-0.5 font-semibold">
                        {timeAgo(notif.createdAt)}
                      </span>
                    </div>
                    <p className={`text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed ${!notif.is_read ? 'font-medium text-slate-600 dark:text-slate-350' : ''}`}>
                      {notif.message}
                    </p>
                  </div>

                  {/* Unread Status Dot indicator */}
                  {!notif.is_read && (
                    <span className="absolute top-1/2 -translate-y-1/2 right-3 h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer View All Link */}
          {user && user.role === "admin" && (
            <div className="pt-2 border-t border-slate-100/85 dark:border-slate-800/60">
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  navigate('/admin/notifications');
                }}
                className="w-full text-center py-2 text-sm font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 bg-transparent border-none cursor-pointer"
              >
                View all notifications
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default AdminNotificationBell;
