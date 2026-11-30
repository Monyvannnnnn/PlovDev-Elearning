import React, { useEffect, useState } from 'react'
import { Users, Briefcase, Ban } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FaGraduationCap } from "react-icons/fa6";
import { PiMoneyWavyBold } from "react-icons/pi";
import { PiVideoFill } from "react-icons/pi";
import { getAdminDashboardStats, getWithdrawalSurveys } from '../../services/Admin.service'
import { useAuth } from '../../hooks/useAuth'

const AnimatedCounter = ({ value, duration = 600, isCurrency = false }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const endVal = parseFloat(value);
    if (isNaN(endVal)) {
      setCount(value);
      return;
    }
    if (endVal === 0) {
      setCount(isCurrency ? "0.00" : "0");
      return;
    }

    let startTime = null;
    let frameId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const currentVal = progress * endVal;
      
      if (isCurrency) {
        if (endVal >= 1000) {
          setCount((currentVal / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "K");
        } else {
          setCount(currentVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
        }
      } else {
        setCount(Math.floor(currentVal));
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frameId);
  }, [value, duration, isCurrency]);

  return <>{count}</>;
};

const RevenueTrendChart = ({ revenueTrend = [] }) => {
  const points = revenueTrend && revenueTrend.length > 0 ? revenueTrend : [
    { month: "Jan", val: 0 },
    { month: "Feb", val: 0 },
    { month: "Mar", val: 0 },
    { month: "Apr", val: 0 },
    { month: "May", val: 0 },
    { month: "Jun", val: 0 }
  ];

  const maxVal = Math.max(...points.map(p => p.val), 100);
  const chartHeight = 160;
  const chartWidth = 500;

  const [progress, setProgress] = useState(0);

  // Serialize points to prevent infinite animation re-triggers on parent updates
  const serializedPoints = JSON.stringify(points);

  useEffect(() => {
    let start = null;
    const duration = 800; // 800ms animation duration
    setProgress(0);
    
    const animate = (timestamp) => {
      if (!start) start = timestamp;
      const elapsed = timestamp - start;
      const nextProgress = Math.min(elapsed / duration, 1);
      const easeOutCubic = 1 - Math.pow(1 - nextProgress, 3);
      setProgress(easeOutCubic);
      
      if (nextProgress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    const frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [serializedPoints]);

  const coords = points.map((p, idx) => {
    const x = (idx / (points.length - 1)) * (chartWidth - 60) + 40;
    const targetY = chartHeight - (p.val / maxVal) * (chartHeight - 40) - 20;
    // Animate the line coordinates rising from baseline (y = 140) to targetY
    const y = 140 - (140 - targetY) * progress;
    return { x, y, month: p.month, val: p.val };
  });

  const linePath = coords.reduce((acc, c, idx) => {
    return idx === 0 ? `M ${c.x} ${c.y}` : `${acc} L ${c.x} ${c.y}`;
  }, "");

  const [hoveredNode, setHoveredNode] = useState(null);

  // Divide chart height (120px active area: 20px to 140px) into 4 sections
  const yTicks = [
    { y: 20, val: maxVal },
    { y: 50, val: maxVal * 0.75 },
    { y: 80, val: maxVal * 0.5 },
    { y: 110, val: maxVal * 0.25 },
    { y: 140, val: 0 }
  ];

  return (
    <div className="bg-white rounded-2xl shadow-md border border-slate-100 p-6 flex flex-col gap-4 mt-6">
      <style>{`
        .revenue-chart-svg circle,
        .revenue-chart-svg text {
          stroke: none !important;
        }

        .revenue-chart-svg text {
          font-size: 8.5px !important;
          font-weight: 600 !important;
        }

        @media (min-width: 768px) {
          .revenue-chart-svg text {
            font-size: 8px !important;
          }
        }

        @media (min-width: 1024px) {
          .revenue-chart-svg text {
            font-size: 8px !important;
          }
        }

        .dark .revenue-chart-svg line {
          stroke: #222222 !important;
        }

        .admin-tooltip-value {
          color: #fde047 !important;
        }
      `}</style>
      <div className="flex justify-between items-center">
        <div>
          <h4 className="text-sm md:text-base lg:text-lg font-bold text-slate-800 tracking-wide font-jakarta">Revenue Analytics</h4>
          <p className="text-[10px] md:text-xs lg:text-sm text-slate-500 font-semibold mt-0.5">Overview of monthly earnings trend</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-pulse"></span>
          <span className="text-[10px] md:text-xs lg:text-sm font-bold uppercase tracking-wider text-slate-400">Earnings Trend</span>
        </div>
      </div>
      
      <div className="relative w-full h-[220px] md:h-[280px] lg:h-[320px]">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full revenue-chart-svg" style={{ overflow: 'visible' }}>
          {/* Horizontal Grid lines */}
          {yTicks.map((tick, idx) => (
            <line 
              key={idx} 
              x1="40" 
              y1={tick.y} 
              x2={chartWidth - 20} 
              y2={tick.y} 
              stroke="#f1f5f9" 
              strokeWidth={idx === yTicks.length - 1 ? "1.5" : "1"} 
              strokeDasharray={idx > 0 && idx < yTicks.length - 1 ? "4" : undefined}
            />
          ))}

          {/* Y-axis labels with commas */}
          {yTicks.map((tick, idx) => (
            <text 
              key={idx} 
              x="30" 
              y={tick.y + 3} 
              textAnchor="end" 
              className="text-[9px] font-semibold fill-slate-400 font-inter"
            >
              {tick.val === 0 ? "0" : Math.round(tick.val).toLocaleString()}
            </text>
          ))}

          {/* Solid line path */}
          {linePath && (
            <path 
              d={linePath} 
              fill="none" 
              stroke="#fbbf24" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          )}

          {/* Solid dots */}
          {coords.map((c, idx) => (
            <g 
              key={idx}
              onMouseEnter={() => setHoveredNode(c)}
              onMouseLeave={() => setHoveredNode(null)}
              className="cursor-pointer"
            >
              {/* Larger transparent hover capture circle */}
              <circle 
                cx={c.x} 
                cy={c.y} 
                r="12" 
                fill="transparent" 
                stroke="none"
              />
              <circle 
                cx={c.x} 
                cy={c.y} 
                r={hoveredNode?.month === c.month ? 6.5 : 4} 
                fill="#fbbf24" 
                stroke="none"
                style={{ transition: 'r 0.15s ease-in-out' }}
              />
              <text x={c.x} y={chartHeight - 4} textAnchor="middle" className="text-[9px] font-semibold fill-slate-400">{c.month}</text>
            </g>
          ))}

          {/* Custom Tooltip */}
          {hoveredNode && (
            <foreignObject
              x={hoveredNode.x - 35}
              y={hoveredNode.y - 42}
              width="70"
              height="32"
              style={{ overflow: 'visible', pointerEvents: 'none' }}
            >
              <div className="bg-slate-900/95 text-white rounded-lg py-0.5 px-1.5 text-center shadow-lg text-[8px] font-bold flex flex-col gap-0 border border-white/10 leading-tight">
                <span>{hoveredNode.month}</span>
                <span className="admin-tooltip-value text-yellow-200 text-[8.5px]">${parseFloat(hoveredNode.val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </foreignObject>
          )}
        </svg>
      </div>
    </div>
  );
};

const InteractiveCalendar = () => {
  const today = new Date();
  const [currentDate, setCurrentDate] = useState(() => {
    const saved = sessionStorage.getItem('admin-dashboard-calendar-current-date');
    return saved ? new Date(saved) : today;
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Start week on Monday (MON TUE WED THU FRI SAT SUN)
  const firstDayOfMonth = new Date(year, month, 1);
  let startOffset = firstDayOfMonth.getDay(); // 0=Sun
  startOffset = startOffset === 0 ? 6 : startOffset - 1; // shift so Mon=0
  const totalDays = new Date(year, month + 1, 0).getDate();

  const days = [];
  for (let i = 0; i < startOffset; i++) days.push(null);
  for (let d = 1; d <= totalDays; d++) days.push(new Date(year, month, d));

  const prevMonth = () => {
    const nd = new Date(year, month - 1, 1);
    setCurrentDate(nd);
    sessionStorage.setItem('admin-dashboard-calendar-current-date', nd.toISOString());
  };

  const nextMonth = () => {
    const nd = new Date(year, month + 1, 1);
    setCurrentDate(nd);
    sessionStorage.setItem('admin-dashboard-calendar-current-date', nd.toISOString());
  };

  const isTodayFn = (date) => {
    if (!date) return false;
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  return (
    <div className="bg-white rounded-2xl p-4 pb-3 shadow-md border border-slate-100/85 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col select-none">
      {/* Header — centered month nav */}
      <div className="flex justify-between items-center mb-3 shrink-0">
        <button
          onClick={prevMonth}
          className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer font-bold text-sm bg-transparent border-none transition-colors duration-150"
        >
          &lt;
        </button>
        <span className="text-sm font-bold text-slate-700 tracking-tight">{monthNames[month]} {year}</span>
        <button
          onClick={nextMonth}
          className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer font-bold text-sm bg-transparent border-none transition-colors duration-150"
        >
          &gt;
        </button>
      </div>

      {/* Weekday row — Mon to Sun */}
      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 shrink-0">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => (
          <span key={d}>{d}</span>
        ))}
      </div>

      {/* Day cells — display only, no click */}
      <div className="grid grid-cols-7 text-center flex-1 content-start">
        {days.map((date, idx) => {
          const todayDay = isTodayFn(date);
          return (
            <div key={idx} className="flex items-center justify-center h-9">
              {date ? (
                <span className={`w-8 h-8 flex items-center justify-center rounded-full text-[13px] font-semibold ${
                  todayDay
                    ? 'bg-yellow-400 text-slate-900 font-extrabold shadow shadow-yellow-300/50'
                    : 'text-slate-700'
                }`}>
                  {date.getDate()}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};


const AdminDashboard = () => {
  const { socket } = useAuth();
  useEffect(() => {
    const sidebar = document.querySelector("nav > ul.w-\\[250px\\]");
    if (!sidebar) return undefined;

    const key = "admin-mobile-sidebar-scroll-left";
    const saveScroll = () => sessionStorage.setItem(key, String(sidebar.scrollLeft));

    const restoreScroll = () => {
      sidebar.scrollLeft = Number(sessionStorage.getItem(key) || 0);
    };

    requestAnimationFrame(restoreScroll);
    setTimeout(restoreScroll, 50);

    sidebar.addEventListener("scroll", saveScroll, { passive: true });
    sidebar.addEventListener("click", saveScroll, true);

    return () => {
      saveScroll();
      sidebar.removeEventListener("scroll", saveScroll);
      sidebar.removeEventListener("click", saveScroll, true);
    };
  }, []);

  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({
    totalUsers: 0,
    totalCourses: 0,
    totalStudents: 0,
    totalInstructors: 0,
    totalRevenue: 0,
    profit: 0,
    openJobs: 0,
    retiredCourses: 0
  });
  const [pendingEvents, setPendingEvents] = useState([]);
  const [listsData, setListsData] = useState({
    topCourses: [],
    topInstructors: [],
    topStudents: []
  });
  const [errorMsg, setErrorMsg] = useState("");
  const [surveys, setSurveys] = useState([]);
  const [surveysLoading, setSurveysLoading] = useState(true);

  const fetchDashboardData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const data = await getAdminDashboardStats();
    if (data) {
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setErrorMsg("");
        if (data.stats) {
          setStatsData(data.stats);
        }
        if (data.lists) {
          setListsData({
            topCourses: data.lists.topCourses || [],
            topInstructors: data.lists.topInstructors || [],
            topStudents: data.lists.topStudents || []
          });
        }
        if (data.pendingEvents) {
          setPendingEvents(data.pendingEvents);
        }
      }
    }
    if (!isSilent) setLoading(false);
  };

  const fetchSurveys = async () => {
    try {
      setSurveysLoading(true);
      const res = await getWithdrawalSurveys();
      if (res && res.data) {
        setSurveys(res.data);
      }
    } catch (e) {
      console.error("Error loading surveys:", e.message);
    } finally {
      setSurveysLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(false);
    fetchSurveys();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = () => {
      fetchDashboardData(true);
      getWithdrawalSurveys().then(res => {
        if (res && res.data) setSurveys(res.data);
      }).catch(() => {});
    };

    socket.on("new_admin_notification", handleRealTimeUpdate);

    return () => {
      socket.off("new_admin_notification", handleRealTimeUpdate);
    };
  }, [socket]);

  const stats = [
    {
      title: 'Total User',
      value: loading ? '...' : <AnimatedCounter value={statsData.totalUsers} />,
      icon: <Users className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.totalUsers,
      isCurrency: false
    },
    {
      title: 'Total Courses',
      value: loading ? '...' : <AnimatedCounter value={statsData.totalCourses} />,
      icon: <PiVideoFill className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.totalCourses,
      isCurrency: false
    },
    {
      title: 'Total Student',
      value: loading ? '...' : <AnimatedCounter value={statsData.totalStudents} />,
      icon: <FaGraduationCap className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.totalStudents,
      isCurrency: false
    },
    {
      title: 'Total Instructors',
      value: loading ? '...' : <AnimatedCounter value={statsData.totalInstructors} />,
      icon: <Users className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.totalInstructors,
      isCurrency: false
    },
    {
      title: 'Total Revenue',
      value: loading ? '...' : <>$<AnimatedCounter value={statsData.totalRevenue} isCurrency={true} /></>,
      icon: <PiMoneyWavyBold className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.totalRevenue,
      isCurrency: true
    },
    {
      title: 'Profit',
      value: loading ? '...' : <>$<AnimatedCounter value={statsData.profit} isCurrency={true} /></>,
      icon: <PiMoneyWavyBold className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />,
      rawValue: statsData.profit,
      isCurrency: true
    },
    {
      title: 'Open Job',
      value: loading ? '...' : <AnimatedCounter value={statsData.openJobs} />,
      icon: <Briefcase className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.openJobs,
      isCurrency: false
    },
    {
      title: 'Retired Courses',
      value: loading ? '...' : <AnimatedCounter value={statsData.retiredCourses} />,
      icon: <Ban className="h-5 w-5 text-slate-800 dark:text-white" />,
      rawValue: statsData.retiredCourses,
      isCurrency: false
    },
  ];

  const getRankBadge = (index) => {
    if (index === 0) {
      return <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-white font-extrabold text-[9px] shadow-sm shadow-amber-400/30 shrink-0">1</span>;
    } else if (index === 1) {
      return <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-r from-slate-300 via-slate-200 to-slate-400 text-white font-extrabold text-[9px] shadow-sm shadow-slate-400/20 shrink-0">2</span>;
    } else if (index === 2) {
      return <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-r from-amber-700 to-amber-900 text-white font-extrabold text-[9px] shadow-sm shadow-amber-800/20 shrink-0">3</span>;
    }
    return <span className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-200 font-extrabold text-[9px] shrink-0">{index + 1}</span>;
  };

  const maxStudents = listsData.topCourses.length > 0 
    ? Math.max(...listsData.topCourses.map(c => c.totalStudents || 0), 1) 
    : 1;

  const maxInstStudents = listsData.topInstructors.length > 0 
    ? Math.max(...listsData.topInstructors.map(i => i.totalInstructorStudents || 0), 1) 
    : 1;


  if (errorMsg) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center bg-white rounded-xl shadow-sm border border-slate-100 font-mono">
        <h2 className="text-xl font-bold text-red-500">Access Denied</h2>
        <p className="text-slate-600 max-w-md">
          {errorMsg.includes("401") || errorMsg.includes("403") 
            ? "You must be signed in with an administrator account to access this panel." 
            : `Failed to connect to the backend server: ${errorMsg}`}
        </p>
        <button 
          onClick={() => window.location.href = '/login'}
          className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-lg duration-200 transition-colors shadow-sm border border-yellow-500 text-sm font-bold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12 font-sans animate-entrance w-full">
      <style>{`
        .payout-tooltip-container {
          position: relative;
        }

        .payout-tooltip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%) translateY(4px);
          background-color: #0f172a;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          padding: 6px 10px;
          border-radius: 8px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 50;
          margin-bottom: 8px;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }

        .payout-tooltip::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border-width: 5px;
          border-style: solid;
          border-color: #0f172a transparent transparent transparent;
        }

        .payout-tooltip-container:hover .payout-tooltip {
          opacity: 1;
          visibility: visible;
          transform: translateX(-50%) translateY(0);
        }
      `}</style>

      {/* Title and Welcome Banner (Styled like Navbar Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Admin Dashboard</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Welcome back, Admin! Here is the latest overview of PlovDev performance.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Grid Stats Cards — styled like the Instructor stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-4 mt-2">
        {stats.map((stat, index) => (
          <div 
            key={index} 
            className={`bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300 animate-entrance ${stat.isCurrency && stat.rawValue >= 1000 ? 'payout-tooltip-container' : ''}`}
          >
            {stat.isCurrency && stat.rawValue >= 1000 && (
              <div className="payout-tooltip">
                Exact: ${parseFloat(stat.rawValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            )}
            {/* Top row: Icon & Title */}
            <div className="flex items-center gap-2.5">
              <span className="shrink-0">{stat.icon}</span>
              <span className="text-[10px] font-extrabold text-slate-700 dark:text-slate-350 uppercase tracking-wider leading-none font-jakarta">{stat.title}</span>
            </div>
            
            {/* Centered Big Value below */}
            <div className="flex items-center justify-center mt-2 flex-1">
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none font-inter">
                {stat.value}
              </h3>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Visualization Section */}
      {!loading && <RevenueTrendChart revenueTrend={statsData.revenueTrend || []} />}

      {/* Lists of Top Performers & Calendar */}
      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* Top Course Card */}
        <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100/85 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 h-[380px] flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4 shrink-0">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 font-jakarta">
              <span className="w-1.5 h-3.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/20"></span>
              Top Course
            </h2>
            <Link to="/admin/courses" className="text-xs text-slate-400 hover:text-cyan-500 font-bold transition-colors">See all</Link>
          </div>
          <div className="flex flex-col gap-3.5 flex-1 overflow-y-auto scrollbar-hide pr-1">
            {listsData.topCourses.map((course, idx) => {
              const percent = ((course.totalStudents || 0) / maxStudents) * 100;
              return (
                <div key={course.id} className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-all duration-200 hover:translate-x-0.5">
                  {getRankBadge(idx)}
                  <div className="w-12 h-8 bg-slate-100 rounded-lg shrink-0 overflow-hidden border border-slate-200/50">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title_en} className="object-cover w-full h-full" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-amber-400 text-slate-950 font-extrabold text-[8px]">
                        PLOV
                      </div>
                    )}
                  </div>
                  <div className="overflow-hidden flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate" title={course.title_en}>{course.title_en}</p>
                    <p className="text-[10px] text-slate-600 font-semibold mt-0.5">{course.totalStudents || 0} Enrolled</p>
                    {/* Visual Performance Bar */}
                    {course.totalStudents > 0 && (
                      <div className="w-full bg-slate-200/50 dark:bg-slate-800 rounded-full h-1 mt-1.5 overflow-hidden">
                        <div className="bg-gradient-to-r from-amber-400 to-yellow-500 h-full rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {!loading && listsData.topCourses.length === 0 && (
              <div className="text-xs text-slate-400 py-8 text-center font-semibold flex-1 flex items-center justify-center">No courses found</div>
            )}
          </div>
        </div>

        {/* Top Instructor Card */}
        <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100/85 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 h-[380px] flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4 shrink-0">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 font-jakarta">
              <span className="w-1.5 h-3.5 rounded-full bg-violet-400 shadow-sm shadow-violet-400/20"></span>
              Top Instructor
            </h2>
            <Link to="/admin/users" className="text-xs text-slate-400 hover:text-cyan-500 font-bold transition-colors">See all</Link>
          </div>
          <div className="flex flex-col gap-3.5 flex-1 overflow-y-auto scrollbar-hide pr-1">
            {listsData.topInstructors.map((inst, idx) => {
              const percent = ((inst.totalInstructorStudents || 0) / maxInstStudents) * 100;
              return (
                <div key={inst.id} className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-all duration-200 hover:translate-x-0.5">
                  {getRankBadge(idx)}
                  <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200/80 shrink-0 overflow-hidden shadow-inner">
                    {inst.userProfile?.profileUrl ? (
                      <img src={inst.userProfile.profileUrl} alt="" className="object-cover w-full h-full" />
                    ) : (
                      <Users size={12} className="text-slate-400" />
                    )}
                  </div>
                  <div className="overflow-hidden flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">{inst.fullName}</p>
                    <p className="text-[10px] text-slate-600 font-semibold mt-0.5">{inst.totalInstructorStudents || 0} Students</p>
                    {/* Visual Performance Bar */}
                    {inst.totalInstructorStudents > 0 && (
                      <div className="w-full bg-slate-200/50 dark:bg-slate-800 rounded-full h-1 mt-1.5 overflow-hidden">
                        <div className="bg-gradient-to-r from-violet-400 to-purple-500 h-full rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {!loading && listsData.topInstructors.length === 0 && (
              <div className="text-xs text-slate-400 py-8 text-center font-semibold flex-1 flex items-center justify-center">No instructors found</div>
            )}
          </div>
        </div>

        {/* Top Student Card */}
        <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100/85 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 h-[380px] flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4 shrink-0">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 font-jakarta">
              <span className="w-1.5 h-3.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/20"></span>
              Top Student
            </h2>
            <Link to="/admin/users" className="text-xs text-slate-400 hover:text-cyan-500 font-bold transition-colors">See all</Link>
          </div>
          <div className="flex flex-col gap-3.5 flex-1 overflow-y-auto scrollbar-hide pr-1">
            {listsData.topStudents.map((stud, idx) => {
              return (
                <div key={stud.id} className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-all duration-200 hover:translate-x-0.5">
                  {getRankBadge(idx)}
                  <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200/80 shrink-0 overflow-hidden shadow-inner">
                    {stud.userProfile?.profileUrl ? (
                      <img src={stud.userProfile.profileUrl} alt="" className="object-cover w-full h-full" />
                    ) : (
                      <Users size={12} className="text-slate-400" />
                    )}
                  </div>
                  <div className="overflow-hidden flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">{stud.fullName}</p>
                    <p className="text-[10px] text-slate-600 font-semibold mt-0.5 flex items-center gap-1 leading-none">
                      <span>{stud.enrolledCoursesCount || 0} crs</span>
                      <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0 inline-block"></span>
                      <span>{stud.certificatesCount || 0} certs</span>
                    </p>
                  </div>
                </div>
              );
            })}
            {!loading && listsData.topStudents.length === 0 && (
              <div className="text-xs text-slate-400 py-8 text-center font-semibold flex-1 flex items-center justify-center">No students found</div>
            )}
          </div>
        </div>

        {/* Interactive Calendar Widget */}
        <InteractiveCalendar events={pendingEvents} />

      </div>

      {/* Exit Surveys & Feedback */}
      <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100/85 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 mt-6 animate-entrance">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 font-jakarta">
            <span className="w-1.5 h-3.5 rounded-full bg-red-400 shadow-sm shadow-red-400/20"></span>
            Exit Surveys & Feedback
          </h2>
          <span className="text-[10px] text-slate-400 font-bold uppercase">Stored Anonymously</span>
        </div>
        <div className="overflow-x-auto min-h-[200px]">
          <table className="w-full text-left border-collapse text-xs font-medium text-slate-700">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Detailed Feedback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {surveysLoading ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-slate-400 font-bold font-mono">Loading surveys...</td>
                </tr>
              ) : surveys.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-slate-400 font-bold">No withdrawal surveys recorded yet.</td>
                </tr>
              ) : (
                surveys.map((survey) => (
                  <tr key={survey.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(survey.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        survey.role === 'instructor' 
                          ? 'bg-violet-100 text-violet-700 border border-violet-200' 
                          : 'bg-blue-100 text-blue-700 border border-blue-200'
                      }`}>
                        {survey.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-bold whitespace-normal max-w-xs">{survey.reason}</td>
                    <td className="py-3 px-4 text-slate-600 font-normal whitespace-normal max-w-md italic leading-relaxed">
                      {survey.feedback || <span className="text-slate-400 not-italic">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard
