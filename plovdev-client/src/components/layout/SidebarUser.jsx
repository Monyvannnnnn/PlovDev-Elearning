import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  MdOutlineDashboard,
  MdOutlineVideoSettings,
  MdOutlineQuestionAnswer,
  MdOutlinePayment,
  MdOutlineDescription,
} from 'react-icons/md';
import { PiStudent } from 'react-icons/pi';
import { FaPlus } from 'react-icons/fa';
import { RiMoneyDollarCircleFill } from 'react-icons/ri';
import { ChevronLeft, ChevronRight } from 'lucide-react';


/* ─── Sidebar NavItem with roll animation matching the navbar ───────────── */
const SidebarNavItem = ({ to, icon: Icon, label, end = false, onClick }) => {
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
            ? 'text-amber-500 bg-amber-500/10 shadow-sm dark:text-amber-400 dark:bg-amber-400/10'
            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full transition-all duration-300 ${isActive ? 'h-5 bg-amber-500 dark:bg-amber-400' : 'h-0 bg-transparent'}`} />
            <Icon className="text-[17px] shrink-0 transition-transform duration-300 group-hover:scale-110" />
            <span className="relative inline-flex flex-col overflow-hidden h-[18px] leading-[18px] flex-1">
              <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover:-translate-y-full">
                {label}
              </span>
              <span className="absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 text-amber-400">
                {label}
              </span>
            </span>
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

const SidebarUser = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    typeof document !== 'undefined' && document.getElementById('global-dark-mode') !== null
  );

  useEffect(() => {
    const updateDarkMode = () => {
      setIsDarkMode(document.getElementById('global-dark-mode') !== null);
    };
    updateDarkMode();
    const observer = new MutationObserver(updateDarkMode);
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, []);

  const closeMobile = () => setIsOpen(false);

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (!e.target.closest('#instructor-sidebar') && !e.target.closest('#instructor-sidebar-toggle-btn')) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <>
      {/* Mobile backdrop overlay */}
      {isOpen && (
        <div
          onClick={closeMobile}
          className="lg:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[58] transition-opacity duration-300"
        />
      )}

      {/* Mobile Chevron toggle — yellow tab exactly like admin, hidden on desktop */}
      <button
        id="instructor-sidebar-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        className={`lg:hidden fixed top-1/2 -translate-y-1/2 left-0 z-[60] flex items-center justify-center w-8 h-16 bg-yellow-400 hover:bg-yellow-500 text-slate-900 rounded-r-xl shadow-lg border-y border-r border-yellow-500/80 transition-transform duration-400 ease-[cubic-bezier(0.4,0,0.2,1)] ${isOpen ? 'translate-x-[280px]' : 'translate-x-0'
          }`}
        aria-label="Toggle instructor sidebar"
      >
        {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
      </button>

      {/* Sidebar — fixed full-height, exactly like admin */}
      <nav
        id="instructor-sidebar"
        className={`
          fixed top-0 left-0 h-screen z-[59] overflow-y-auto overflow-x-hidden scrollbar-hide hover:scrollbar-default
          transition-transform duration-400 ease-[cubic-bezier(0.4,0,0.2,1)]

          w-[280px] lg:w-[260px]

          bg-white/70 backdrop-blur-2xl
          border-r border-slate-200/80
          shadow-[4px_0_30px_rgba(15,23,42,0.06)]
          pt-[72px] lg:pt-0

          ${isDarkMode ? 'dark !bg-slate-955/80 !border-slate-800/60 !shadow-[4px_0_30px_rgba(0,0,0,0.3)]' : ''}
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo header */}
        <div className="px-5 py-5 border-b border-slate-100/80 dark:border-slate-800/60">
          <div className="flex items-center justify-between">
            <Link to="/instructor" onClick={closeMobile} className="flex items-center cursor-pointer no-underline group/logo">
              <span className="select-none flex items-center font-black tracking-tight text-xl transition-colors duration-300">
                <span className="text-slate-400 font-medium transition-transform duration-300 group-hover/logo:-translate-x-1 mr-0.5">&lt;</span>
                <span className="text-slate-900 dark:text-white font-extrabold">Plov</span>
                <span className="text-yellow-400 font-extrabold">Dev</span>
                <span className="text-slate-400 font-medium transition-transform duration-300 group-hover/logo:translate-x-1 ml-0.5">/&gt;</span>
              </span>
            </Link>
          </div>
          {/* Instructor badge */}
          <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 dark:bg-amber-400/10 dark:border-amber-400/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 tracking-wide uppercase">Instructor Panel</span>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="px-3 pb-6">
          <SectionLabel>Overview</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/instructor" end icon={MdOutlineDashboard} label="Dashboard" onClick={closeMobile} />
            <SidebarNavItem to="/instructor/mycourse" icon={MdOutlineVideoSettings} label="My Course" onClick={closeMobile} />
            <SidebarNavItem to="/instructor/student" icon={PiStudent} label="Student" onClick={closeMobile} />
          </ul>

          <SectionLabel>Content</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/instructor/createcourse" icon={FaPlus} label="Create Course" onClick={closeMobile} />
            <SidebarNavItem to="/instructor/q&a" icon={MdOutlineQuestionAnswer} label="Q & A" onClick={closeMobile} />
          </ul>

          <SectionLabel>Finance</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/instructor/payment" icon={MdOutlinePayment} label="Payment" onClick={closeMobile} />
            <SidebarNavItem to="/instructor/payout" icon={RiMoneyDollarCircleFill} label="Payout" onClick={closeMobile} />
          </ul>

          <SectionLabel>Legal</SectionLabel>
          <ul className="list-none p-0 m-0 space-y-1">
            <SidebarNavItem to="/instructor/terms" icon={MdOutlineDescription} label="Terms & Conditions" onClick={closeMobile} />
          </ul>




        </div>
      </nav>
    </>
  );
};

export default SidebarUser;
