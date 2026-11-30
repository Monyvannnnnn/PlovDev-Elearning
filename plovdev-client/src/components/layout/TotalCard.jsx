import React, { useEffect, useState } from 'react'
import { getLandingPageData } from '../../services/Course.service'

const TotalCard = ({ theme = "amber" }) => {
  const [stats, setStats] = useState({
    students: 0,
    instructors: 0,
    courses: 0,
    activeJobs: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      const data = await getLandingPageData();
      if (data && data.stats) {
        setStats(data.stats);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className='total-card-container relative w-full rounded-3xl border border-slate-800/80 p-10 max-md:p-6 text-white grid grid-cols-2 md:grid-cols-4 gap-8 text-center mt-16 overflow-hidden select-none animate-entrance' style={{ backgroundColor: '#0f172a' }}>

      <div className="group flex flex-col justify-center items-center py-4 px-2 rounded-2xl transition-all duration-300 hover:bg-white/5 border border-transparent hover:border-white/5">
        <div className={`stat-number font-black text-4xl lg:text-5xl transition-transform duration-300 group-hover:scale-105 ${
          theme === 'yellow' ? 'text-yellow-400' : 'text-amber-400'
        }`}>
          {stats.students.toLocaleString()}
        </div>
        <div className='text-xs lg:text-sm font-semibold tracking-wider text-slate-400 mt-2 uppercase font-outfit'>
          Students Joined
        </div>
      </div>

      <div className="group flex flex-col justify-center items-center py-4 px-2 rounded-2xl transition-all duration-300 hover:bg-white/5 border border-transparent hover:border-white/5">
        <div className={`stat-number font-black text-4xl lg:text-5xl transition-transform duration-300 group-hover:scale-105 ${
          theme === 'yellow' ? 'text-yellow-400' : 'text-amber-400'
        }`}>
          {stats.instructors.toLocaleString()}
        </div>
        <div className='text-xs lg:text-sm font-semibold tracking-wider text-slate-400 mt-2 uppercase font-outfit'>
          Expert Instructors
        </div>
      </div>

      <div className="group flex flex-col justify-center items-center py-4 px-2 rounded-2xl transition-all duration-300 hover:bg-white/5 border border-transparent hover:border-white/5">
        <div className={`stat-number font-black text-4xl lg:text-5xl transition-transform duration-300 group-hover:scale-105 ${
          theme === 'yellow' ? 'text-yellow-400' : 'text-amber-400'
        }`}>
          {stats.courses.toLocaleString()}
        </div>
        <div className='text-xs lg:text-sm font-semibold tracking-wider text-slate-400 mt-2 uppercase font-outfit'>
          Premium Courses
        </div>
      </div>

      <div className="group flex flex-col justify-center items-center py-4 px-2 rounded-2xl transition-all duration-300 hover:bg-white/5 border border-transparent hover:border-white/5">
        <div className={`stat-number font-black text-4xl lg:text-5xl transition-transform duration-300 group-hover:scale-105 ${
          theme === 'yellow' ? 'text-yellow-400' : 'text-amber-400'
        }`}>
          {stats.activeJobs.toLocaleString()}
        </div>
        <div className='text-xs lg:text-sm font-semibold tracking-wider text-slate-400 mt-2 uppercase font-outfit'>
          Active Jobs
        </div>
      </div>
    </div>
  )
}

export default TotalCard;