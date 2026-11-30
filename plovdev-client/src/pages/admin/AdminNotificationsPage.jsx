import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bell, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  GraduationCap, 
  FileText, 
  UserCheck, 
  DollarSign, 
  BookOpen, 
  Eye, 
  CheckCircle,
  Inbox
} from 'lucide-react';
import { 
  getAdminNotifications, 
  markAllNotificationsAsRead, 
  markNotificationAsRead 
} from '../../services/Admin.service';
import { toast } from 'react-toastify';

const AdminNotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, read
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [showRowCountDropdown, setShowRowCountDropdown] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await getAdminNotifications();
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to load notifications:", err);
      toast.error("Failed to load system notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read");
      window.dispatchEvent(new Event('admin_notifications_updated'));
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      toast.error("Failed to mark all as read");
    }
  };

  const handleMarkReadSingle = async (e, notif) => {
    e.stopPropagation();
    if (notif.is_read) return;

    try {
      await markNotificationAsRead(notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
      toast.success("Notification marked as read");
      window.dispatchEvent(new Event('admin_notifications_updated'));
    } catch (err) {
      console.error("Failed to mark as read:", err);
      toast.error("Failed to mark as read");
    }
  };

  const handleNavigateToResource = async (notif) => {
    // Mark as read if not already read
    if (!notif.is_read) {
      try {
        await markNotificationAsRead(notif.id);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
        window.dispatchEvent(new Event('admin_notifications_updated'));
      } catch (err) {
        console.error("Failed to mark as read:", err);
      }
    }

    // Redirect to corresponding page
    const title = notif.title.toLowerCase();
    if (title.includes("enrollment")) {
      let studentName = notif.user?.fullName || notif.user?.userName || "";
      const match = notif.message.match(/^(.*?) has enrolled in/);
      if (match) {
        studentName = match[1];
      }
      navigate(`/admin/payments?search=${encodeURIComponent(studentName)}`);
    } else if (title.includes("course")) {
      if (notif.courseId) {
        navigate(`/admin/courses/${notif.courseId}/review`);
      } else {
        navigate('/admin/courses');
      }
    } else if (title.includes("instructor") || title.includes("apply")) {
      if (notif.userId) {
        navigate(`/admin/users/${notif.userId}`);
      } else {
        navigate('/admin/users');
      }
    } else if (title.includes("job")) {
      const match = notif.message.match(/"([^"]+)"/);
      const jobTitle = match ? match[1] : '';
      navigate(`/admin/jobs?search=${encodeURIComponent(jobTitle)}&tab=pending`);
    } else if (title.includes("payout")) {
      let teacherName = notif.user?.fullName || notif.user?.userName || "";
      if (!teacherName) {
        const match = notif.message.match(/for instructor (.*?)\.?$/);
        if (match) teacherName = match[1];
      }
      navigate(`/admin/payouts?search=${encodeURIComponent(teacherName)}`);
    } else {
      loadNotifications();
    }
  };

  const getNotificationIcon = (title) => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes("enrollment")) return <GraduationCap className="w-5 h-5 text-emerald-500" />;
    if (lowerTitle.includes("course")) return <BookOpen className="w-5 h-5 text-yellow-500" />;
    if (lowerTitle.includes("instructor") || lowerTitle.includes("apply")) return <UserCheck className="w-5 h-5 text-blue-500" />;
    if (lowerTitle.includes("job")) return <FileText className="w-5 h-5 text-purple-500" />;
    if (lowerTitle.includes("payout")) return <DollarSign className="w-5 h-5 text-amber-600" />;
    return <Bell className="w-5 h-5 text-slate-500" />;
  };

  // Filter notifications
  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'unread') return !notif.is_read;
    if (filter === 'read') return notif.is_read;
    return true;
  });

  // Paginate notifications
  const totalItems = filteredNotifications.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredNotifications.slice(indexOfFirstItem, indexOfLastItem);

  const formatFullDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const timeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  };

  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    
    const pages = new Set();
    pages.add(1);
    pages.add(totalPages);
    
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    
    for (let i = start; i <= end; i++) {
      pages.add(i);
    }
    
    const sortedPages = Array.from(pages).sort((a, b) => a - b);
    const result = [];
    
    let prev = 0;
    for (const page of sortedPages) {
      if (prev > 0 && page - prev > 1) {
        result.push("...");
      }
      result.push(page);
      prev = page;
    }
    
    return result;
  };

  return (
    <div className="w-full bg-white dark:bg-[#121212] rounded-3xl border border-slate-200/80 dark:border-[#2a2a2a] p-6 sm:p-8 shadow-xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-[#2a2a2a] pb-6 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Notifications Log
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            System audit trail and real-time triggers history.
          </p>
        </div>
        
        {notifications.filter(n => !n.is_read).length > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 dark:bg-yellow-500 dark:hover:bg-yellow-600 text-slate-900 font-bold transition-all duration-200 shadow-md shadow-yellow-400/10 cursor-pointer border-none"
          >
            <CheckCircle className="w-4 h-4" /> Mark all as read
          </button>
        )}
      </div>

      {/* Tabs and Filtering */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div className="flex bg-slate-100 dark:bg-[#1e1e1e] p-1 rounded-xl w-full sm:w-auto">
          {['all', 'unread', 'read'].map(tab => (
            <button
              key={tab}
              onClick={() => {
                setFilter(tab);
                setCurrentPage(1);
              }}
              className={`flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-lg capitalize transition-all duration-200 cursor-pointer border-none ${
                filter === tab
                  ? 'bg-white dark:bg-[#2a2a2a] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 bg-transparent'
              }`}
            >
              {tab} ({
                tab === 'all' 
                  ? notifications.length 
                  : tab === 'unread' 
                    ? notifications.filter(n => !n.is_read).length 
                    : notifications.filter(n => n.is_read).length
              })
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-4 text-xs font-semibold text-slate-400 dark:text-slate-500">
          <div className="flex items-center gap-2">
            <span>Show:</span>
            
            {/* Custom Row Count Dropdown */}
            <div className="relative shrink-0">
              <button
                onClick={() => setShowRowCountDropdown(!showRowCountDropdown)}
                className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-[#2a2a2a] text-slate-800 dark:text-slate-200 text-xs rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-amber-300/80 focus:border-amber-300/80 font-bold cursor-pointer min-w-[95px] text-left flex items-center justify-between relative shadow-sm transition-all duration-150"
              >
                <span>{itemsPerPage} rows</span>
                <span className="absolute right-2.5 top-3.5 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 pointer-events-none" />
              </button>

              {/* Backdrop click handler */}
              {showRowCountDropdown && (
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setShowRowCountDropdown(false)}
                />
              )}

              {/* Dropdown list */}
              <div className={`absolute right-0 mt-1.5 w-28 rounded-xl bg-white dark:bg-[#1a1a1a] shadow-xl border border-slate-100 dark:border-[#2a2a2a] py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
                showRowCountDropdown 
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
                  : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
              }`}>
                {[5, 10, 20, 50].map((num) => (
                  <button
                    key={num}
                    onClick={() => {
                      setItemsPerPage(num);
                      setCurrentPage(1);
                      setShowRowCountDropdown(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors duration-150 cursor-pointer border-none bg-transparent ${
                      itemsPerPage === num 
                        ? 'bg-yellow-50 dark:bg-yellow-950/20 text-slate-900 dark:text-white font-bold' 
                        : 'text-slate-750 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-[#2a2a2a]'
                    }`}
                  >
                    <span>{num} rows</span>
                    {itemsPerPage === num && (
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          <span>
            Showing {totalItems === 0 ? 0 : indexOfFirstItem + 1} - {Math.min(indexOfLastItem, totalItems)} of {totalItems} items
          </span>
        </div>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">Loading audit history...</p>
        </div>
      ) : currentItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Inbox className="w-16 h-16 text-slate-300 dark:text-slate-700 mb-4" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">No notifications found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            There are no notifications in the "{filter}" category matching the current filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {currentItems.map(notif => (
            <div
              key={notif.id}
              onClick={() => handleNavigateToResource(notif)}
              className={`group flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl border border-slate-100 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] hover:bg-slate-50/50 dark:hover:bg-[#1a1a1a] transition-all duration-200 cursor-pointer relative ${
                !notif.is_read 
                  ? 'bg-slate-50/30 dark:bg-slate-900/10' 
                  : ''
              }`}
            >
              {/* Pulsing blue dot for unread status */}
              {!notif.is_read && (
                <span className="absolute top-3 right-3 h-2.5 w-2.5 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
              )}

              {/* Left Details */}
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 p-3 rounded-2xl bg-slate-100/60 dark:bg-[#1e1e1e] group-hover:bg-white dark:group-hover:bg-[#2a2a2a] transition-all duration-150">
                  {getNotificationIcon(notif.title)}
                </div>
                
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`text-base text-slate-900 dark:text-white ${!notif.is_read ? 'font-bold' : 'font-semibold'}`}>
                      {notif.title}
                    </h3>
                    {!notif.is_read && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    {notif.message}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500 font-semibold pt-1">
                    <span title={formatFullDate(notif.createdAt)}>{timeAgo(notif.createdAt)}</span>
                    <span>•</span>
                    <span>{formatFullDate(notif.createdAt)}</span>
                  </div>
                </div>
              </div>

              {/* Right Action buttons */}
              <div className="flex items-center gap-3 pl-14 md:pl-0">
                {!notif.is_read && (
                  <button
                    onClick={(e) => handleMarkReadSingle(e, notif)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-100 hover:border-blue-400 bg-blue-50/40 hover:bg-blue-50 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400 dark:hover:bg-blue-950/40 text-blue-600 font-bold text-xs transition-all duration-200 cursor-pointer"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" /> Mark read
                  </button>
                )}
                
                <button
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-500/5 dark:border-[#333] dark:hover:border-teal-500 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 font-bold text-sm transition-all duration-200 cursor-pointer bg-transparent"
                >
                  <Eye className="w-4 h-4" /> Review
                </button>
              </div>
            </div>
          ))}
        </div>
      )}      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-8 border-t border-slate-100 dark:border-[#2a2a2a] pt-6">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#333] hover:bg-slate-50 dark:hover:bg-[#1e1e1e] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer bg-transparent"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-1.5">
            {getPageNumbers().map((pageNum, idx) => {
              if (pageNum === '...') {
                return (
                  <span 
                    key={`ellipsis-${idx}`} 
                    className="w-9 h-9 flex items-center justify-center text-xs font-bold text-slate-400 dark:text-slate-500 select-none"
                  >
                    ...
                  </span>
                );
              }
              const isActive = currentPage === pageNum;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-9 h-9 flex items-center justify-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border-none ${
                    isActive
                      ? 'bg-slate-950 text-white dark:bg-yellow-500 dark:text-slate-950 font-extrabold shadow-md shadow-slate-950/15 dark:shadow-yellow-500/10'
                      : 'bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1e1e1e]'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#333] hover:bg-slate-50 dark:hover:bg-[#1e1e1e] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer bg-transparent"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminNotificationsPage;
