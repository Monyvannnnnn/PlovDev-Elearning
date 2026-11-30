import React, { useState, useEffect, useRef } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Menu,
  X,
  Home,
  BookOpen,
  Info,
  Briefcase,
  Award,
  Heart,
  User,
  LogOut,
  LayoutDashboard,
  GraduationCap,
  Search,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import AdminNotificationBell from "./AdminNotificationBell";

const NavItem = ({
  to,
  label,
  className = "",
  activeColor = "text-yellow-500",
  hoverColor = "hover:text-slate-900 dark:hover:text-slate-900",
  rollColor = "text-yellow-400",
}) => {
  return (
    <li>
      <NavLink
        to={to}
        end={to === "/"}
        className={({ isActive }) =>
          `group relative py-2 text-sm font-medium transition-colors duration-300 no-underline whitespace-nowrap ${isActive
            ? activeColor
            : `text-slate-600 dark:text-slate-600 ${hoverColor}`
          } ${className}`
        }
      >
        <span className="relative inline-flex flex-col overflow-hidden h-[20px] leading-[20px]">
          <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover:-translate-y-full">
            {label}
          </span>
          <span
            className={`absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 ${rollColor}`}
          >
            {label}
          </span>
        </span>
      </NavLink>
    </li>
  );
};

const RollingText = ({ label, activeColor = "text-yellow-500" }) => {
  return (
    <span className="relative inline-flex flex-col overflow-hidden h-[20px] leading-[20px]">
      <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover:-translate-y-full">
        {label}
      </span>
      <span
        className={`absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 ${activeColor}`}
      >
        {label}
      </span>
    </span>
  );
};

const NavbarAfterLogin = ({ hasSidebar = false }) => {
  const [menuOpen, IsmenuOpen] = useState(false)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const [menuTop, setMenuTop] = useState(0)
  const navRef = useRef(null)
  const profileDropdownRef = useRef(null)
  const { user, logout } = useAuth()
  const location = useLocation()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState(hasSidebar ? "" : (searchParams.get("search") || ""))

  useEffect(() => {
    if (hasSidebar) {
      setSearchQuery("")
    } else {
      setSearchQuery(searchParams.get("search") || "");
    }
  }, [searchParams, location.pathname, hasSidebar])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    if (menuOpen) {
      document.body.classList.add("navbar-menu-open");
    } else {
      document.body.classList.remove("navbar-menu-open");
    }
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("navbar-menu-open");
    };
  }, [menuOpen]);

  useEffect(() => {
    if (menuOpen && navRef.current) {
      setMenuTop(navRef.current.offsetHeight);
    }
  }, [menuOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (menuOpen && navRef.current) {
        setMenuTop(navRef.current.offsetHeight);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [menuOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/courses?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/courses");
    }
  };

  return (
    <>
      <nav ref={navRef} className={`global-navbar fixed z-[80] bg-white/50 backdrop-blur-2xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] transition-all duration-300 px-0 lg:px-2 lg:top-5 lg:rounded-full top-0 left-0 w-full max-w-full rounded-none border-x-0 border-t-0 ${hasSidebar
        ? 'lg:left-[260px] lg:translate-x-0 lg:w-[calc(100%-260px)] lg:max-w-none left-0 w-full max-w-full'
        : 'lg:left-1/2 lg:-translate-x-1/2 lg:w-[1200px] lg:max-w-[95%] left-0 w-full max-w-full'
        }`}>
        <div className='flex justify-center items-center text-base w-full'>
          <div className='flex justify-between items-center w-full px-2 py-2 md:px-3 lg:px-6 gap-2 md:gap-6'>
            <div className={`flex items-center gap-2 cursor-pointer flex-shrink-0 ${hasSidebar ? 'lg:hidden' : ''}`}>
              <Link to="/" className="flex items-center cursor-pointer no-underline group/logo">
                <span className="select-none flex items-center font-black tracking-tight text-lg md:text-2xl transition-colors duration-300">
                  <span className="text-slate-455 font-medium transition-transform duration-300 group-hover/logo:-translate-x-1 mr-0.5">
                    &lt;
                  </span>
                  <span className="text-slate-900 font-extrabold">Plov</span>
                  <span className="text-yellow-400 font-extrabold">Dev</span>
                  <span className="text-slate-455 font-medium transition-transform duration-300 group-hover/logo:translate-x-1 ml-0.5">
                    /&gt;
                  </span>
                </span>
              </Link>
            </div>

            <ul className="m-0 max-lg:hidden flex gap-6 items-center flex-shrink-0 whitespace-nowrap list-none p-0">
              <NavItem to="/" label="Home" />
              <NavItem to="/courses" label="Courses" />
              <NavItem to="/aboutus" label="About Us" />
              <NavItem to="/jobboard" label="Job Board" />
            </ul>

            {/* search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex md:w-full md:flex-1 md:max-w-md items-center gap-1.5 rounded-full border border-slate-200/85 bg-slate-100/70 px-3 py-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.03)] backdrop-blur-md transition focus-within:border-yellow-400 focus-within:bg-white focus-within:shadow-[0_0_20px_rgba(250,204,21,0.08)]"
            >
              <button
                type="submit"
                className="bg-transparent border-none p-0 cursor-pointer flex items-center justify-center"
              >
                <Search className="h-4 w-4 text-slate-400 transition hover:text-yellow-500 dark:hover:text-yellow-500" />
              </button>
              <input
                type="text"
                placeholder="Search courses"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-slate-800 outline-none placeholder:text-slate-450 pr-1 sm:pr-2"
              />
            </form>

            <div className="flex items-center gap-2 md:gap-4 relative md:flex-shrink-0 whitespace-nowrap">
              <form
                onSubmit={handleSearchSubmit}
                className="flex md:hidden flex-1 min-w-0 max-w-[85px] min-[360px]:max-w-[110px] min-[390px]:max-w-[130px] min-[420px]:max-w-[155px] sm:max-w-[220px] items-center gap-1 rounded-full border border-slate-200/85 bg-slate-100/70 px-2 py-1 shadow-[0_10px_30px_rgba(15,23,42,0.03)] backdrop-blur-md transition focus-within:border-yellow-400 focus-within:bg-white focus-within:shadow-[0_0_20px_rgba(250,204,21,0.08)]"
              >
                <button
                  type="submit"
                  className="bg-transparent border-none p-0 cursor-pointer flex items-center justify-center"
                >
                  <Search className="h-4 w-4 text-slate-400 transition hover:text-yellow-500 dark:hover:text-yellow-500" />
                </button>
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-base md:text-xs text-slate-800 outline-none placeholder:text-slate-450 pr-1"
                />
              </form>
              <div
                onMouseEnter={() => setProfileDropdownOpen(false)}
                className="relative max-md:hidden group py-1.5"
              >
                <button
                  className={`group-hover:!text-yellow-400 transition-colors duration-300 whitespace-nowrap flex items-center gap-1 cursor-pointer border-none bg-transparent text-sm font-medium outline-none ${location.pathname.startsWith("/instructor") || location.pathname.startsWith("/recruiter") ? "!text-yellow-500 dark:!text-yellow-500" : "text-slate-600 dark:text-slate-600"}`}
                >
                  Join Us
                  <ChevronDown className={`w-3.5 h-3.5 transition-all duration-300 group-hover:rotate-180 group-hover:!text-yellow-400 ${location.pathname.startsWith("/instructor") || location.pathname.startsWith("/recruiter") ? "!text-yellow-500" : "text-slate-455"}`} />
                </button>
                <div className="absolute left-0 top-full mt-2 w-40 rounded-xl border border-slate-200 bg-white/80 backdrop-blur-xl p-2 shadow-2xl opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-250 z-50 flex flex-col before:content-[''] before:absolute before:-top-2 before:left-0 before:right-0 before:h-2 before:bg-transparent">
                  <Link
                    to="/instructor"
                    className="group/item w-full text-left rounded-lg px-3 py-2 text-sm transition duration-150 cursor-pointer font-semibold no-underline bg-transparent hover:bg-transparent"
                  >
                    <span className={`transition-colors duration-300 ${location.pathname.startsWith("/instructor") ? "!text-yellow-500" : "text-slate-700 dark:!text-white group-hover/item:!text-yellow-500"}`}>
                      Instructor
                    </span>
                  </Link>
                  <Link
                    to="/recruiter"
                    className="group/item w-full text-left rounded-lg px-3 py-2 text-sm transition duration-150 cursor-pointer font-semibold no-underline bg-transparent hover:bg-transparent"
                  >
                    <span className={`transition-colors duration-300 ${location.pathname.startsWith("/recruiter") ? "!text-yellow-500" : "text-slate-700 dark:!text-white group-hover/item:!text-yellow-500"}`}>
                      Recruiter
                    </span>
                  </Link>
                </div>
              </div>

              <div className="max-md:hidden list-none p-0 flex items-center">
                <NavItem to="/mylearning" label="My Learning" />
              </div>

              {user && <AdminNotificationBell />}

              {user && (
                <div ref={profileDropdownRef} className="relative max-sm:hidden z-50">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="w-10 h-10 rounded-full border border-slate-200/80 dark:border-slate-200/80 hover:border-slate-350 dark:hover:border-slate-350 bg-slate-150 dark:bg-slate-150 text-slate-800 dark:text-slate-800 font-bold flex items-center justify-center cursor-pointer shadow-sm overflow-hidden outline-none transition-all duration-300"
                  >
                    {user?.userProfile?.profileUrl ? (
                      <img
                        src={user?.userProfile?.profileUrl}
                        alt={user?.fullName || "User profile"}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      user?.fullName?.charAt(0).toUpperCase() || "U"
                    )}
                  </button>

                  {profileDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-slate-200 dark:border-slate-200 bg-white/80 dark:bg-white/80 backdrop-blur-xl p-2 shadow-2xl z-50 flex flex-col">
                      <div className="px-3 py-2 border-b border-slate-100/80 dark:border-slate-100/80 mb-1">
                        <p className="text-[10px] text-slate-400 dark:text-slate-400 uppercase font-bold tracking-wider">
                          Signed in as
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-800 truncate">
                          {user?.fullName || "User"}
                        </p>
                      </div>

                      {user?.role === "admin" && (
                        <NavLink
                          to="/admin/dashboard"
                          onClick={() => setProfileDropdownOpen(false)}
                          className={({ isActive }) =>
                            `w-full text-left rounded-lg px-3 py-2 text-sm transition duration-150 cursor-pointer font-semibold no-underline ${isActive ? "bg-slate-50 dark:bg-slate-50 text-yellow-500 dark:text-yellow-500" : "text-slate-700 dark:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                          }
                        >
                          Admin Dashboard
                        </NavLink>
                      )}

                      <NavLink
                        to={
                          user?.role === "admin"
                            ? "/admin/profile"
                            : "/myprofile"
                        }
                        onClick={() => setProfileDropdownOpen(false)}
                        className={({ isActive }) =>
                          `w-full text-left rounded-lg px-3 py-2 text-sm transition duration-150 cursor-pointer font-semibold no-underline ${isActive ? "bg-slate-50 dark:bg-slate-50 text-yellow-500 dark:text-yellow-500" : "text-slate-700 dark:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                        }
                      >
                        My Profile
                      </NavLink>

                      <NavLink
                        to="/favorites"
                        onClick={() => setProfileDropdownOpen(false)}
                        className={({ isActive }) =>
                          `w-full text-left rounded-lg px-3 py-2 text-sm transition duration-150 cursor-pointer font-semibold no-underline flex items-center gap-2 ${isActive ? "bg-slate-50 dark:bg-slate-50 text-yellow-500 dark:text-yellow-500" : "text-slate-700 dark:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                        }
                      >
                        Favorites
                      </NavLink>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          logout();
                        }}
                        className="w-full text-left rounded-lg px-3 py-2 text-sm text-red-600 dark:text-red-600 hover:bg-red-50 dark:hover:bg-red-50 transition duration-150 cursor-pointer font-semibold border-none bg-transparent"
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={() => IsmenuOpen(!menuOpen)}
                className="lg:hidden p-2 rounded-lg text-slate-500 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-100 transition-colors flex items-center justify-center"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
              >
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        style={{ top: menuTop }}
        className={`fixed inset-0 left-0 right-0 bottom-0 z-50 bg-white dark:bg-white border-t border-slate-200/80 dark:border-slate-200/80 lg:rounded-2xl shadow-2xl text-base lg:hidden transition-all duration-300 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto flex flex-col justify-between ${menuOpen ? "translate-y-0 opacity-100 pointer-events-auto" : "-translate-y-2 opacity-0 pointer-events-none"}`}
      >
        <div className="flex flex-col space-y-5">
          {/* User Profile Header Card */}
          {user && (
            <div className="bg-slate-50 dark:bg-slate-50 border border-slate-100 dark:border-slate-100 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full border border-slate-200 dark:border-slate-200 bg-slate-150 dark:bg-slate-150 text-slate-800 dark:text-slate-800 font-bold flex items-center justify-center overflow-hidden flex-shrink-0">
                {user?.userProfile?.profileUrl ? (
                  <img
                    src={user?.userProfile?.profileUrl}
                    alt={user?.fullName || "User profile"}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  user?.fullName?.charAt(0).toUpperCase() || "U"
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-800 truncate leading-tight">
                  {user?.fullName || "User"}
                </p>
                <p className="text-[10px] text-yellow-600 dark:text-yellow-600 font-bold uppercase tracking-wider mt-0.5">
                  {user?.role || "Student"}
                </p>
              </div>
            </div>
          )}

          {/* General Navigation Group */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-2.5 px-3">
              Navigation
            </h3>
            <ul className="space-y-1 list-none p-0 m-0">
              <li>
                <NavLink
                  to="/"
                  end
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-650 dark:text-yellow-650 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <Home
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="Home" />
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/courses"
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-650 dark:text-yellow-650 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <BookOpen
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="Courses" />
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/aboutus"
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-650 dark:text-yellow-650 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <Info
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="About Us" />
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/jobboard"
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-650 dark:text-yellow-650 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <Briefcase
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="Job Board" />
                </NavLink>
              </li>
            </ul>
          </div>

          {/* My Space Group (Favorites, Profiles, My Learning) */}
          <div className="flex flex-col">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-2.5 px-3">
              My Space
            </h3>
            <ul className="space-y-1 list-none p-0 m-0">
              {/* Admin Dashboard — always visible in mobile menu for admin users */}
              {user && user.role === "admin" && (
                <li>
                  <NavLink
                    to="/admin/dashboard"
                    onClick={() => IsmenuOpen(false)}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-650 dark:text-yellow-650 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                    }
                  >
                    <LayoutDashboard
                      size={18}
                      className="transition-transform duration-300 group-hover:scale-110"
                    />
                    <RollingText label="Admin Dashboard" />
                  </NavLink>
                </li>
              )}
              {/* My Learning */}
              <li className="md:hidden">
                <NavLink
                  to="/mylearning"
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-655 dark:text-yellow-655 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <Award
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="My Learning" />
                </NavLink>
              </li>
              {/* My Profile */}
              <li className="sm:hidden">
                <NavLink
                  to={user?.role === "admin" ? "/admin/profile" : "/myprofile"}
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-655 dark:text-yellow-655 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <User
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="My Profile" />
                </NavLink>
              </li>
              {/* Favorites */}
              <li className="sm:hidden">
                <NavLink
                  to="/favorites"
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-655 dark:text-yellow-655 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <Heart
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="Favorites" />
                </NavLink>
              </li>
            </ul>
          </div>

          {/* Portal Actions (Instructor / Recruiter) */}
          <div className="md:hidden">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-2.5 px-3">
              Portals
            </h3>
            <ul className="space-y-1 list-none p-0 m-0">
              <li>
                <NavLink
                  to="/instructor"
                  end
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-655 dark:text-yellow-655 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <GraduationCap
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="Instructor Portal" />
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/recruiter"
                  onClick={() => IsmenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? "bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-655 dark:text-yellow-655 font-bold" : "text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900"}`
                  }
                >
                  <Briefcase
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                  <RollingText label="Recruiter Portal" />
                </NavLink>
              </li>
            </ul>
          </div>
        </div>

        {/* Logout Action Button */}
        {user && (
          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-100">
            <button
              onClick={() => {
                IsmenuOpen(false);
                logout();
              }}
              className="w-full py-2.5 px-4 bg-red-50 dark:bg-red-50 hover:bg-red-100/60 dark:hover:bg-red-100/60 text-red-600 dark:text-red-600 hover:text-red-700 dark:hover:text-red-700 rounded-xl font-bold flex items-center justify-center gap-2 border border-red-100 dark:border-red-100 transition-all duration-200 cursor-pointer shadow-sm active:scale-[0.98]"
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </div>

      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm lg:hidden z-40"
          onClick={() => IsmenuOpen(false)}
        />
      )}
    </>
  );
};

export default NavbarAfterLogin;
