import React, { useState } from 'react'
import HeroSectionCard from '../../components/layout/HeroSectionCard'
import Slide1 from '../../assets/slide/0_-PlYrowviB7dC2he.jpg'
import Slide2 from '../../assets/slide/360_F_704047800_C2q4lGPhAPMO5WCzEyRY38VAvB84wwe8.jpg'
import Slide3 from '../../assets/slide/coding-team-collaboration-stockcake.jpg'
import Slide4 from '../../assets/slide/images.jpeg'
import Slide5 from '../../assets/slide/istockphoto-1716708218-612x612.jpg'

const slides = [Slide1, Slide2, Slide3, Slide4, Slide5];
import ValueSection from '../../components/about/ValueSection'
import TotalCard from '../../components/layout/TotalCard'
import GetAllCourse from '../../components/courses/GetAllCourse'
import JoinUsBanner from '../../components/layout/JoinUsBanner'
import { useAuth } from '../../hooks/useAuth'
import { Link } from 'react-router-dom'
import {
  PlayCircle,
  Code2,
  BadgeCheck,
  Building2,
  ChevronRight,
  Check
} from 'lucide-react'
import JsLogo from '../../assets/icons/javascript-logo-javascript-icon-transparent-free-png.webp'
import PythonLogo from '../../assets/icons/Python-logo-notext.svg.png'
import ReactLogo from '../../assets/icons/React-icon.svg.png'
import TsLogo from '../../assets/icons/1775816397-typescript-logo.avif'
import NodeLogo from '../../assets/icons/Node.js_logo.svg.png'
import HtmlLogo from '../../assets/icons/the-html5-logo-with-the-number-5-in-the-center-free-png.webp'

const TechLogo = ({ name, svgIcon }) => {
  return (
    <div className="tech-logo-card flex items-center justify-center gap-3 px-8 py-3 bg-white/50 border border-slate-200/40 rounded-full hover:border-yellow-500 hover:bg-white transition-all duration-300 transform hover:scale-105 select-none shadow-xs">
      {svgIcon}
      <span className="font-sans font-bold text-slate-700 tracking-tight text-xs md:text-sm whitespace-nowrap">{name}</span>
    </div>
  );
};

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <div className='max-w-[1200px] mx-auto px-4 md:px-6 mt-28 overflow-hidden'>
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        @keyframes marquee-reverse {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0%); }
        }
        .animate-marquee {
          display: flex;
          width: max-content;
          animation: marquee 30s linear infinite;
        }
        .animate-marquee-reverse {
          display: flex;
          width: max-content;
          animation: marquee-reverse 30s linear infinite;
        }
        .animate-marquee:hover, .animate-marquee-reverse:hover {
          animation-play-state: paused;
        }
        /* Dark mode marquee side fades - match dark background */
        html.dark .marquee-fade-left {
          background: linear-gradient(to right, #131313, transparent) !important;
        }
        html.dark .marquee-fade-right {
          background: linear-gradient(to left, #131313, transparent) !important;
        }
        /* Dark mode marquee container background */
        html.dark .marquee-container {
          background-color: #262625 !important;
          border-color: #4b4a48 !important;
        }
        /* Dark mode tech logo pill cards */
        html.dark .tech-logo-card {
          background-color: #131313 !important;
          border-color: #4b4a48 !important;
        }
        html.dark .tech-logo-card:hover {
          background-color: #262625 !important;
          border-color: #facc15 !important;
        }
        html.dark .tech-logo-card span {
          color: #a4a4a4 !important;
        }
        /* Dark mode: badge + ghost link should be outlined, not solid yellow */
        html.dark .homepage-badge {
          background-color: transparent !important;
          color: #facc15 !important;
          border: 1px solid rgba(250,204,21,0.4) !important;
        }
        html.dark .browse-courses-btn {
          background-color: transparent !important;
          color: #facc15 !important;
          border-color: rgba(250,204,21,0.35) !important;
        }
        html.dark .browse-courses-btn:hover {
          background-color: rgba(250,204,21,0.08) !important;
          border-color: #facc15 !important;
        }
        html.dark .browse-courses-btn svg {
          color: #facc15 !important;
        }
        /* Dark mode: feature framework cards */
        html.dark .framework-card {
          background-color: #262625 !important;
          border-color: #4b4a48 !important;
        }
        html.dark .framework-card:hover {
          background-color: #1e1e1d !important;
          border-color: #facc15 !important;
        }
        html.dark .framework-card h3 {
          color: #ffffff !important;
        }
        html.dark .framework-card p {
          color: #a4a4a4 !important;
        }
        html.dark .framework-icon {
          background-color: rgba(250,204,21,0.08) !important;
          color: #facc15 !important;
        }
        html.dark .framework-icon svg {
          color: #facc15 !important;
        }
      `}</style>

      {/* Hero Section */}
      <HeroSectionCard
        Title1="Develop your"
        Title2="/potential"
        Subtitle="Grow in your career and unlock new opportunities by learning in-demand skills in AI, data, coding, cybersecurity, and more."
        img={Slide5}
        bgPosition="center 10%"
        theme="yellow"
        slides={slides}
      />

      {/* Tech Stack Marquee */}
      <div className="marquee-container w-full border border-slate-100 bg-slate-50/50 py-8 px-2 mt-8 mb-16 rounded-3xl overflow-hidden relative shadow-xs flex flex-col gap-4">
        <div className="marquee-fade-left absolute left-0 top-0 bottom-0 w-24 z-10 pointer-events-none" style={{ background: 'linear-gradient(to right, #f8fafc, transparent)' }} />
        <div className="marquee-fade-right absolute right-0 top-0 bottom-0 w-24 z-10 pointer-events-none" style={{ background: 'linear-gradient(to left, #f8fafc, transparent)' }} />

        <div className="text-center mb-1">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
            Master the most in-demand technologies and tools
          </span>
        </div>

        <div className="overflow-hidden flex">
          <div className="animate-marquee-reverse flex items-center gap-6">
            {/* Set 1 */}
            <TechLogo name="JavaScript" svgIcon={<img src={JsLogo} alt="JavaScript" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="Python" svgIcon={<img src={PythonLogo} alt="Python" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="React" svgIcon={<img src={ReactLogo} alt="React" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="TypeScript" svgIcon={<img src={TsLogo} alt="TypeScript" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="Node.js" svgIcon={<img src={NodeLogo} alt="Node.js" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="HTML5" svgIcon={<img src={HtmlLogo} alt="HTML5" className="w-5 h-5 object-contain shrink-0" />} />

            {/* Set 2 Duplicated for loop */}
            <TechLogo name="JavaScript" svgIcon={<img src={JsLogo} alt="JavaScript" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="Python" svgIcon={<img src={PythonLogo} alt="Python" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="React" svgIcon={<img src={ReactLogo} alt="React" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="TypeScript" svgIcon={<img src={TsLogo} alt="TypeScript" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="Node.js" svgIcon={<img src={NodeLogo} alt="Node.js" className="w-5 h-5 object-contain shrink-0" />} />
            <TechLogo name="HTML5" svgIcon={<img src={HtmlLogo} alt="HTML5" className="w-5 h-5 object-contain shrink-0" />} />
          </div>
        </div>
      </div>

      {/* Featured Courses Header & List */}
      <div className="w-full relative mt-8 mb-16">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
          <div className="text-left">
            <span className="homepage-badge text-xs font-semibold tracking-wider text-yellow-500 uppercase bg-yellow-500/10 px-3.5 py-1.5 rounded-full select-none">
              Explore Catalog
            </span>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mt-3 mb-0 font-outfit">
              Featured Skill Paths
            </h2>
            <p className="text-slate-500 text-sm mt-2 max-w-xl">
              Practical, hands-on tech courses designed to build real competence and get you job-ready.
            </p>
          </div>
          <Link
            to="/courses"
            className="browse-courses-btn flex items-center gap-1 text-xs font-bold text-yellow-500 hover:text-yellow-500 bg-yellow-500/5 hover:bg-yellow-500/10 border border-yellow-500/15 rounded-xl px-5 py-3 transition duration-200 no-underline whitespace-nowrap self-stretch md:self-auto text-center justify-center shadow-xs"
          >
            Browse All Courses
            <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
          </Link>
        </div>

        <GetAllCourse limit={8} />
      </div>

      {/* Statistics section */}
      <TotalCard theme="yellow" />

      {/* Dynamic Learning Framework Section */}
      <div className="py-24 border-t border-slate-100 text-center relative overflow-hidden select-none w-full">


        <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200/40">
          Our Framework
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-slate-800 mt-5 mb-3 tracking-tight font-outfit">
          How PlovDev Works
        </h2>
        <p className="text-slate-500 max-w-xl mx-auto text-sm leading-relaxed mb-16">
          A structured 4-step path engineered to take you from a curious beginner to a verified, hired professional.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
          {/* Card 1 */}
          <div className="framework-card bg-white border border-slate-100 hover:border-yellow-500 rounded-2xl p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
            <div className="framework-icon w-10 h-10 rounded-xl bg-white/8 text-yellow-500 flex items-center justify-center mb-4" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <PlayCircle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 mt-4 mb-2">Watch & Practice</h3>
            <p className="text-slate-500 text-xs leading-relaxed m-0">
              Access high-definition, project-focused courses built specifically for modern technology roles.
            </p>
          </div>

          {/* Card 2 */}
          <div className="framework-card bg-white border border-slate-100 hover:border-yellow-500 rounded-2xl p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
            <div className="framework-icon w-10 h-10 rounded-xl bg-white/8 text-yellow-500 flex items-center justify-center mb-4" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <Code2 className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 mt-4 mb-2">Build Real Apps</h3>
            <p className="text-slate-500 text-xs leading-relaxed m-0">
              Apply lessons immediately by developing complete, production-ready web and system applications.
            </p>
          </div>

          {/* Card 3 */}
          <div className="framework-card bg-white border border-slate-100 hover:border-yellow-500 rounded-2xl p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
            <div className="framework-icon w-10 h-10 rounded-xl bg-white/8 text-yellow-500 flex items-center justify-center mb-4" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <BadgeCheck className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 mt-4 mb-2">Get Vouched</h3>
            <p className="text-slate-500 text-xs leading-relaxed m-0">
              Submit assignments, pass course milestones, and unlock verifiable certificates to prove your expertise.
            </p>
          </div>

          {/* Card 4 */}
          <div className="framework-card bg-white border border-slate-100 hover:border-yellow-500 rounded-2xl p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
            <div className="framework-icon w-10 h-10 rounded-xl bg-white/8 text-yellow-500 flex items-center justify-center mb-4" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <Building2 className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 mt-4 mb-2">Land Tech Jobs</h3>
            <p className="text-slate-500 text-xs leading-relaxed m-0">
              Feature your credentials on the PlovDev Job Board and apply directly to hiring local companies.
            </p>
          </div>
        </div>
      </div>

      {/* Value statement vision cards */}
      <ValueSection theme="yellow" />

      {/* Join PlovDev Banner */}
      {!isAuthenticated && <JoinUsBanner />}

      {/* Premium Glassmorphic Newsletter Box at bottom */}
      <div className="relative bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl p-10 md:p-14 text-center mt-8 mb-20">
        {/* Ambient lighting inside newsletters */}


        <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
          <span className="text-[10px] font-black tracking-widest text-yellow-500 uppercase">
            Newsletter
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-4 mb-2 tracking-tight font-outfit">
            Stay ahead in tech & careers
          </h2>
          <p className="text-slate-400 text-xs md:text-sm max-w-md mt-1 mb-8 leading-relaxed">
            Get updates on new practical courses, technology trends, and exclusive tech job listings in Cambodia.
          </p>

          {subscribed ? (
            <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 rounded-2xl px-6 py-4 flex items-center gap-3 animate-in fade-in duration-200">
              <Check className="w-5 h-5 flex-shrink-0" strokeWidth={3} />
              <span className="text-xs font-bold uppercase tracking-wider">Subscription Successful! Welcome aboard.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 w-full max-w-md items-stretch sm:items-center">
              <input
                type="email"
                required
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 bg-slate-900/60 border border-slate-800 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/10 transition-all placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-black py-3.5 px-6 rounded-xl text-xs transition duration-200 cursor-pointer whitespace-nowrap"
              >
                Subscribe Now
              </button>
            </form>
          )}

          <p className="text-[10px] text-slate-600 mt-4 select-none">
            No spam. Only high-value releases. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </div>
  )
}

export default HomePage