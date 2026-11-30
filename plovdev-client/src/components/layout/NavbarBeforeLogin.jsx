import React, { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Menu, X, Home, BookOpen, Info, Briefcase, LogIn, UserPlus, Search } from 'lucide-react';

const NavItem = ({ to, label, end }) => {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          `group relative py-2 text-sm font-medium transition-colors duration-300 no-underline whitespace-nowrap ${
            isActive ? 'text-yellow-500' : 'text-slate-600 dark:text-slate-600 hover:text-slate-900 dark:hover:text-slate-900'
          }`
        }
      >
        <span className="relative inline-flex flex-col overflow-hidden h-[20px] leading-[20px]">
          <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover:-translate-y-full">
            {label}
          </span>
          <span className="absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 text-yellow-400">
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
      <span className={`absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 ${activeColor}`}>
        {label}
      </span>
    </span>
  );
};

const NavbarBeforeLogin = () => {
  const [menuOpen, IsmenuOpen] = useState(false)
  const [menuTop, setMenuTop] = useState(0)
  const navRef = useRef(null)
  const location = useLocation()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isAdminPage = location.pathname.startsWith('/admin')
  const [searchQuery, setSearchQuery] = useState(isAdminPage ? "" : (searchParams.get("search") || ""))

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) {
      setSearchQuery("")
    } else {
      setSearchQuery(searchParams.get("search") || "")
    }
  }, [searchParams, location.pathname])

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
      setMenuTop(navRef.current.offsetHeight)
    }
  }, [menuOpen])

  useEffect(() => {
    const handleResize = () => {
      if (menuOpen && navRef.current) {
        setMenuTop(navRef.current.offsetHeight)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [menuOpen])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/courses?search=${encodeURIComponent(searchQuery.trim())}`)
    } else {
      navigate("/courses")
    }
  }

  return (
    <>
      <nav ref={navRef} className='global-navbar fixed z-50 bg-white/50 backdrop-blur-2xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] transition-all duration-300 px-2 lg:top-5 lg:rounded-full lg:left-1/2 lg:-translate-x-1/2 lg:w-[1200px] lg:max-w-[95%] top-0 left-0 w-full max-w-full rounded-none border-x-0 border-t-0'>
        <div className='flex justify-center items-center text-base w-full'>
          <div className='flex justify-between items-center w-full h-16 px-2.5 sm:px-4 lg:px-6 gap-2 md:gap-6'>
              <Link to="/" className="flex items-center cursor-pointer no-underline group/logo flex-shrink-0 min-w-fit">
                <span className="select-none flex items-center font-black tracking-tight text-lg md:text-2xl transition-colors duration-300">
                  <span className="text-slate-455 font-medium transition-transform duration-300 group-hover/logo:-translate-x-1 mr-0.5">&lt;</span>
                  <span className="text-slate-900 font-extrabold">Plov</span>
                  <span className="text-yellow-400 font-extrabold">Dev</span>
                  <span className="text-slate-455 font-medium transition-transform duration-300 group-hover/logo:translate-x-1 ml-0.5">/&gt;</span>
                </span>
              </Link>
            
            <ul className='m-0 max-lg:hidden flex gap-6 items-center list-none p-0'>
              <NavItem to="/" label="Home" end={true} />
              <NavItem to="/courses" label="Courses" />
              <NavItem to="/aboutus" label="About Us" />
              <NavItem to="/jobboard" label="Job Board" />
            </ul>

            {/* search */}
            <form 
              onSubmit={handleSearchSubmit} 
              className="hidden md:flex md:w-full md:flex-1 md:max-w-md items-center gap-1.5 rounded-full border border-slate-200/85 bg-slate-100/70 px-3 py-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.03)] backdrop-blur-md transition focus-within:border-yellow-400 focus-within:bg-white focus-within:shadow-[0_0_20px_rgba(250,204,21,0.08)]"
            >
              <button type="submit" className="bg-transparent border-none p-0 cursor-pointer flex items-center justify-center">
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

            <div className='flex items-center gap-2 md:gap-4'>
              <form
                onSubmit={handleSearchSubmit}
                className="flex md:hidden flex-1 min-w-0 max-w-[110px] min-[360px]:max-w-[130px] min-[390px]:max-w-[180px] sm:max-w-[220px] items-center gap-1.5 rounded-full border border-slate-200/85 bg-slate-100/70 px-2 py-1.5 min-[360px]:px-2.5 shadow-[0_10px_30px_rgba(15,23,42,0.03)] backdrop-blur-md transition focus-within:border-yellow-400 focus-within:bg-white focus-within:shadow-[0_0_20px_rgba(250,204,21,0.08)]"
              >
                <button type="submit" className="bg-transparent border-none p-0 cursor-pointer flex items-center justify-center">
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
              <div className='max-md:hidden'>
                <Link to="/login" className='group relative py-2 text-sm font-medium text-slate-600 dark:text-slate-600 hover:text-slate-900 dark:hover:text-slate-900 transition-colors duration-300 no-underline whitespace-nowrap'>
                  <span className="relative inline-flex flex-col overflow-hidden h-[20px] leading-[20px]">
                    <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover:-translate-y-full">
                      Sign In
                    </span>
                    <span className="absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover:translate-y-0 text-yellow-400">
                      Sign In
                    </span>
                  </span>
                </Link>
              </div>
              <div className='max-md:hidden'>
                <Link
                  to="/signup"
                  className="bg-yellow-400 dark:bg-yellow-400 hover:bg-yellow-500 dark:hover:bg-yellow-500 text-slate-900 dark:text-slate-900 font-semibold px-5 py-2 rounded-full text-sm transition-all duration-300 active:scale-[0.97] shadow-sm hover:shadow-md no-underline whitespace-nowrap block group/signup"
                >
                  <span className="relative inline-flex flex-col overflow-hidden h-[20px] leading-[20px]">
                    <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform group-hover/signup:-translate-y-full">
                      Sign Up
                    </span>
                    <span className="absolute left-0 top-0 inline-block transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] transform will-change-transform translate-y-full group-hover/signup:translate-y-0 text-slate-900">
                      Sign Up
                    </span>
                  </span>
                </Link>
              </div>

              <button
                onClick={() => IsmenuOpen(!menuOpen)}
                className='lg:hidden p-2 rounded-lg text-slate-500 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-100 transition-colors flex items-center justify-center'
                aria-label={menuOpen ? "Close menu" : "Open menu"}
              >
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

      </nav>

      {/* Mobile menu */}
      <div style={{ top: menuTop }} className={`fixed inset-0 left-0 right-0 bottom-0 z-50 bg-white dark:bg-white border-t border-slate-200/80 dark:border-slate-200/80 lg:rounded-2xl shadow-2xl text-base lg:hidden transition-all duration-300 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto flex flex-col justify-between ${menuOpen ? 'translate-y-0 opacity-100 pointer-events-auto' : '-translate-y-2 opacity-0 pointer-events-none'}`}>
          <div className="flex flex-col space-y-5">
            <div>
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-3 px-3">Navigation</h3>
              <ul className="space-y-1.5 list-none p-0 m-0">
                <li>
                  <NavLink 
                    to="/" 
                    end 
                    onClick={() => IsmenuOpen(false)} 
                    className={({ isActive }) => `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? 'bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-600 font-bold' : 'text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900'}`}
                  >
                    <Home size={18} className="transition-transform duration-300 group-hover:scale-110" />
                    <RollingText label="Home" />
                  </NavLink>
                </li>
                <li>
                  <NavLink 
                    to="/courses" 
                    onClick={() => IsmenuOpen(false)} 
                    className={({ isActive }) => `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? 'bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-600 font-bold' : 'text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900'}`}
                  >
                    <BookOpen size={18} className="transition-transform duration-300 group-hover:scale-110" />
                    <RollingText label="Courses" />
                  </NavLink>
                </li>
                <li>
                  <NavLink 
                    to="/aboutus" 
                    onClick={() => IsmenuOpen(false)} 
                    className={({ isActive }) => `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? 'bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-600 font-bold' : 'text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900'}`}
                  >
                    <Info size={18} className="transition-transform duration-300 group-hover:scale-110" />
                    <RollingText label="About Us" />
                  </NavLink>
                </li>
                <li>
                  <NavLink 
                    to="/jobboard" 
                    onClick={() => IsmenuOpen(false)} 
                    className={({ isActive }) => `group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 no-underline ${isActive ? 'bg-yellow-400/10 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-600 font-bold' : 'text-slate-600 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-50 hover:text-slate-900 dark:hover:text-slate-900'}`}
                  >
                    <Briefcase size={18} className="transition-transform duration-300 group-hover:scale-110" />
                    <RollingText label="Job Board" />
                  </NavLink>
                </li>
              </ul>
            </div>
          </div>

          <div className="md:hidden pt-6 mt-6 border-t border-slate-100 dark:border-slate-100 flex flex-col gap-3">
            <Link 
              to="/login" 
              onClick={() => IsmenuOpen(false)} 
              className="flex items-center justify-center gap-2 w-full border border-slate-200 dark:border-slate-200 text-slate-700 dark:text-slate-700 font-semibold py-2.5 rounded-xl text-sm transition-all duration-200 hover:bg-slate-50 dark:hover:bg-slate-50 no-underline"
            >
              <LogIn size={16} />
              <span>Sign In</span>
            </Link>
            <Link 
              to="/signup" 
              onClick={() => IsmenuOpen(false)} 
              className="flex items-center justify-center gap-2 w-full bg-yellow-400 dark:bg-yellow-400 hover:bg-yellow-500 dark:hover:bg-yellow-500 text-slate-900 dark:text-slate-900 font-semibold py-2.5 rounded-xl text-sm transition-all duration-200 shadow-sm active:scale-[0.98] no-underline"
            >
              <UserPlus size={16} />
              <span>Sign Up Free</span>
            </Link>
          </div>
        </div>

      {menuOpen && (
        <div 
          className="fixed inset-0 bg-black/30 backdrop-blur-sm lg:hidden z-40"
          onClick={() => IsmenuOpen(false)}
        />
      )}
    </>
  )
}

export default NavbarBeforeLogin

