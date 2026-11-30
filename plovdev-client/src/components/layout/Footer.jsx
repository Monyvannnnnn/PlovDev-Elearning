import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import {
  FaTelegram,
  FaFacebook,
  FaYoutube,
  FaGithub,
} from "react-icons/fa";

const FooterLink = ({ to, children, external }) => {
  const base =
    "text-slate-400 hover:!text-yellow-500 text-sm transition-all duration-200 hover:translate-x-1 no-underline block py-0.5 w-fit transform-gpu";
  if (external) {
    return (
      <a href={to} target="_blank" rel="noopener noreferrer" className={base}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={base}>
      {children}
    </Link>
  );
};

const FooterHeading = ({ children }) => (
  <h3 className="text-white font-semibold text-xs tracking-widest uppercase mb-4">
    {children}
  </h3>
);

export default function Footer() {
  const { isAuthenticated } = useAuth();
  return (
    <footer className="bg-slate-950 border-t border-slate-800/60 text-slate-300 w-full mt-auto">
      <div className="w-[1200px] max-w-[95%] mx-auto py-14 px-2">

        {/* Main Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">

          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-1">
            {/* Logo */}
            <Link to="/" className="inline-flex items-center no-underline group/logo mb-4">
              <span className="select-none flex items-center font-black tracking-tight text-2xl">
                <span className="text-slate-500 font-medium transition-transform duration-300 group-hover/logo:-translate-x-1 mr-0.5">&lt;</span>
                <span className="text-white font-extrabold">Plov</span>
                <span className="text-yellow-400 font-extrabold">Dev</span>
                <span className="text-slate-500 font-medium transition-transform duration-300 group-hover/logo:translate-x-1 ml-0.5">/&gt;</span>
              </span>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-[260px]">
              Structured learning for beginner developers in Cambodia.
              Available in English &amp; Khmer. Free to start.
            </p>

            <p className="mt-3 text-xs text-slate-600">
              Above and Beyond School · Team 404
            </p>

            {/* Social Icons */}
            <div className="flex items-center gap-3 mt-6">
              <a
                href="https://t.me/plovdev"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-yellow-500 text-slate-400 hover:text-slate-900 flex items-center justify-center transition-all duration-250 hover:scale-110"
              >
                <FaTelegram size={16} />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-yellow-500 text-slate-400 hover:text-slate-900 flex items-center justify-center transition-all duration-250 hover:scale-110"
              >
                <FaFacebook size={16} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-yellow-500 text-slate-400 hover:text-slate-900 flex items-center justify-center transition-all duration-250 hover:scale-110"
              >
                <FaYoutube size={16} />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-yellow-500 text-slate-400 hover:text-slate-900 flex items-center justify-center transition-all duration-250 hover:scale-110"
              >
                <FaGithub size={16} />
              </a>
            </div>
          </div>

          {/* Courses Column */}
          <div>
            <FooterHeading>Courses</FooterHeading>
            <ul className="space-y-1 list-none p-0 m-0">
              <li><FooterLink to="/courses?search=python">Python</FooterLink></li>
              <li><FooterLink to="/courses?search=javascript">JavaScript</FooterLink></li>
              <li><FooterLink to="/courses?search=react">React</FooterLink></li>
              <li><FooterLink to="/courses?search=sql">SQL</FooterLink></li>
              <li><FooterLink to="/courses?search=nodejs">Node.js</FooterLink></li>
              <li><FooterLink to="/courses">Browse All</FooterLink></li>
            </ul>
          </div>

          {/* Platform Column */}
          <div>
            <FooterHeading>Platform</FooterHeading>
            <ul className="space-y-1 list-none p-0 m-0">
              <li><FooterLink to="/">Home</FooterLink></li>
              <li><FooterLink to="/aboutus">About Us</FooterLink></li>
              <li><FooterLink to="/jobboard">Job Board</FooterLink></li>
              <li><FooterLink to="/instructor">Teach on PlovDev</FooterLink></li>
              <li><FooterLink to="/recruiter">Post a Job</FooterLink></li>
            </ul>
          </div>

          {/* Support Column */}
          <div>
            <FooterHeading>Support</FooterHeading>
            <ul className="space-y-1 list-none p-0 m-0">
              {!isAuthenticated ? (
                <>
                  <li><FooterLink to="/login">Sign In</FooterLink></li>
                  <li><FooterLink to="/signup">Sign Up Free</FooterLink></li>
                </>
              ) : (
                <>
                  <li><FooterLink to="/mylearning">My Learning</FooterLink></li>
                  <li><FooterLink to="/favorites">Favorites</FooterLink></li>
                </>
              )}
              <li>
                <FooterLink
                  to="https://t.me/plovdev_jobs_bot"
                  external
                >
                  @plovdev_jobs_bot
                </FooterLink>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-800/70 mt-12 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-xs text-slate-600 order-2 sm:order-1">
            © 2026 <span className="text-slate-500">PlovDev</span>. All rights reserved.
          </p>
          <div className="flex items-center gap-5 order-1 sm:order-2">
            <span className="text-xs text-slate-600 hover:!text-yellow-500 transition-colors duration-200 select-none cursor-default">
              Terms
            </span>
            <span className="text-xs text-slate-600 hover:!text-yellow-500 transition-colors duration-200 select-none cursor-default">
              Privacy
            </span>
            <span className="text-xs text-slate-700">
              Made with <span className="text-yellow-500">♥</span> in Cambodia
            </span>
          </div>
        </div>

      </div>
    </footer>
  );
}
