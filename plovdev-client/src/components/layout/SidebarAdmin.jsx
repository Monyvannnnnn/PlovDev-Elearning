import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { MdOutlineDashboard, MdOutlineVideoSettings, MdOutlinePayment, MdOutlineWork, MdOutlineNotifications } from "react-icons/md";
import { RiMoneyDollarCircleFill } from "react-icons/ri";
import { FaUserGroup } from "react-icons/fa6";
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getAdminNotifications } from '../../services/Admin.service';

/* ─── Sidebar NavItem with roll animation matching the navbar ───────────── */
const SidebarNavItem = ({ to, icon: Icon, label, end = false, onClick, badge, activeColor = "text-teal-500", rollColor = "text-teal-400", activeBg = "bg-teal-500/10" }) => {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        onClick={onClick}
        className={({ isActive }) =>
          `group relative flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-semibold no-underline
          transition-all duration-300 outline-none focus:outline-none
          ${isActive
            ? `${activeColor} ${activeBg} shadow-sm dark:text-teal-400 dark:bg-teal-500/10`
            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60'
          }`
        }
      >
        {/* Active indicator bar */}
        {({ isActive }) => (
          <>
            <span className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full transition-all duration-300 ${isActive ? 'h-5 bg-teal-500 dark:bg-teal-400' : 'h-0 bg-transparent'}`} />
            <Icon className="text-[17px] shrink-0 transition-transform duration-300 group-hover:scale-110" />
            <span className="relative inline-flex flex-col overflow-hidden h-[18px] leading-[18px] flex-1">
              <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover:-translate-y-full">
                {label}
              </span>
              <span className={`absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 ${rollColor}`}>
                {label}
              </span>
            </span>
            {badge}
          </>
        )}
      </NavLink>
    </li>
  );
};

const SectionLabel = ({ children }) => (
  <div className="px-4 pt-6 pb-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-[0.15em] uppercase select-none">
    {children}
  </div>
);

const SidebarAdmin = () => {
  const { socket } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    typeof document !== 'undefined' && document.getElementById('global-dark-mode') !== null
  );

  const loadNotifications = async () => {
    try {
      const data = await getAdminNotifications();
      setUnreadCount((data || []).filter(n => !n.is_read).length);
    } catch (err) {
      console.error("Failed to load notifications in sidebar:", err);
    }
  };

  useEffect(() => {
    loadNotifications();
    const handleUpdate = () => loadNotifications();
    window.addEventListener('admin_notifications_updated', handleUpdate);
    return () => window.removeEventListener('admin_notifications_updated', handleUpdate);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleNew = () => setUnreadCount(prev => prev + 1);
    socket.on("new_admin_notification", handleNew);
    return () => socket.off("new_admin_notification", handleNew);
  }, [socket]);

  useEffect(() => {
    const updateDarkMode = () => {
      setIsDarkMode(document.getElementById('global-dark-mode') !== null);
    };
    updateDarkMode();
    const observer = new MutationObserver(updateDarkMode);
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, []);

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (!e.target.closest('#admin-sidebar') && !e.target.closest('#sidebar-toggle-btn')) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const closeMobile = () => setIsOpen(false);

  return (
    <>
      {/* Mobile backdrop overlay */}
      {isOpen && (
        <div
          onClick={closeMobile}
          className="lg:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[58] transition-opacity duration-300"
        />
      )}

      {/* Mobile Chevron toggle — hidden on desktop */}
      <button
        id="sidebar-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        className={`lg:hidden fixed top-1/2 -translate-y-1/2 left-0 z-[60] flex items-center justify-center w-8 h-16 bg-yellow-400 hover:bg-yellow-500 text-slate-900 rounded-r-xl shadow-lg border-y border-r border-yellow-500/80 transition-transform duration-400 ease-[cubic-bezier(0.4,0,0.2,1)] ${
          isOpen ? 'translate-x-[280px]' : 'translate-x-0'
        }`}
        aria-label="Toggle sidebar"
      >
        {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
      </button>

      {/* Sidebar */}
      <nav className={`
        fixed top-0 left-0 h-screen z-[59] overflow-y-auto overflow-x-hidden scrollbar-hide hover:scrollbar-default
        transition-transform duration-400 ease-[cubic-bezier(0.4,0,0.2,1)]

        w-[280px] lg:w-[260px]

        bg-white/70 backdrop-blur-2xl
        border-r border-slate-200/80
        shadow-[4px_0_30px_rgba(15,23,42,0.06)]
        pt-[72px] lg:pt-0

        ${isDarkMode ? 'dark !bg-slate-955/80 !border-slate-800/60 !shadow-[4px_0_30px_rgba(0,0,0,0.3)]' : ''}
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>

        {/* Logo header */}
        <div className="px-5 py-5 border-b border-slate-100/80 dark:border-slate-800/60">
          <div className="flex items-center justify-between">
            <Link to="/admin/dashboard" onClick={closeMobile} className="flex items-center cursor-pointer no-underline group/logo">
              <span className="select-none flex items-center font-black tracking-tight text-xl transition-colors duration-300">
                <span className="text-slate-400 font-medium transition-transform duration-300 group-hover/logo:-translate-x-1 mr-0.5">&lt;</span>
                <span className="text-slate-900 dark:text-white font-extrabold">Plov</span>
                <span className="text-yellow-400 font-extrabold">Dev</span>
                <span className="text-slate-400 font-medium transition-transform duration-300 group-hover/logo:translate-x-1 ml-0.5">/&gt;</span>
              </span>
            </Link>
          </div>
          {/* Admin badge */}
          <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 tracking-wide uppercase">Admin Panel</span>
          </div>
        </div>

        {/* Nav links */}
        <div className="px-3 pb-6">
          <SectionLabel>Overview</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/admin/dashboard" end icon={MdOutlineDashboard} label="Dashboard" onClick={closeMobile} />
            <SidebarNavItem
              to="/admin/notifications"
              icon={MdOutlineNotifications}
              label="Notifications"
              onClick={closeMobile}
              badge={unreadCount > 0 ? (
                <span className="flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white px-1 leading-none shadow-sm shrink-0 animate-pulse badge-white-text">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            />
            <SidebarNavItem to="/admin/courses" icon={MdOutlineVideoSettings} label="Courses" onClick={closeMobile} />
            <SidebarNavItem to="/admin/users" icon={FaUserGroup} label="Users" onClick={closeMobile} />
          </ul>

          <SectionLabel>Finance</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/admin/payments" icon={MdOutlinePayment} label="Payments" onClick={closeMobile} />
            <SidebarNavItem to="/admin/payouts" icon={RiMoneyDollarCircleFill} label="Payouts" onClick={closeMobile} />
          </ul>

          <SectionLabel>Manage</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/admin/jobs" icon={MdOutlineWork} label="Job Board" onClick={closeMobile} />
          </ul>
        </div>
      </nav>
    </>
  );
};

export default SidebarAdmin;
