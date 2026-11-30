import React from 'react';
import { 
  SiReact, 
  SiTailwindcss, 
  SiFigma, 
  SiNodedotjs, 
  SiExpress, 
  SiPostgresql
} from 'react-icons/si';

const TechStack = () => {
  const technologies = [
    { 
      name: "Figma", 
      icon: <SiFigma className="w-3.5 h-3.5 antialiased" />, 
      hoverClass: "hover:border-yellow-500 hover:text-yellow-500 dark:hover:border-yellow-400 dark:hover:text-yellow-400" 
    },
    { 
      name: "React", 
      icon: <SiReact className="w-4 h-4 antialiased" />, 
      hoverClass: "hover:border-yellow-500 hover:text-yellow-500 dark:hover:border-yellow-400 dark:hover:text-yellow-400" 
    },
     { 
      name: "Tailwind CSS", 
      icon: <SiTailwindcss className="w-4 h-4 antialiased" />, 
      hoverClass: "hover:border-yellow-500 hover:text-yellow-500 dark:hover:border-yellow-400 dark:hover:text-yellow-400" 
    },
    { 
      name: "Node.js", 
      icon: <SiNodedotjs className="w-4 h-4 antialiased" />, 
      hoverClass: "hover:border-yellow-500 hover:text-yellow-500 dark:hover:border-yellow-400 dark:hover:text-yellow-400" 
    },
    { 
      name: "Express", 
      icon: <SiExpress className="w-4 h-4 antialiased" />, 
      hoverClass: "hover:border-yellow-500 hover:text-yellow-500 dark:hover:border-yellow-400 dark:hover:text-yellow-400" 
    },
    { 
      name: "PostgreSQL", 
      icon: <SiPostgresql className="w-4 h-4 antialiased" />, 
      hoverClass: "hover:border-yellow-500 hover:text-yellow-500 dark:hover:border-yellow-400 dark:hover:text-yellow-400" 
    },
  ];

  return (
    <section className="py-20 w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200/40 select-none">
            Platform Tech Stack
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mt-5 mb-3 tracking-tight select-none">
            Built Collaboratively
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto text-base select-none">
            PlovDev was engineered from the ground up using these core technologies, spanning interface design, frontend, backend API, database, and DevOps.
          </p>
        </div>

        {/* Interactive Badges (Standardized Tailwind Spacing & Larger Sizing) */}
        <div className="flex flex-row flex-nowrap items-center gap-4 overflow-x-auto pt-4 pb-6 scrollbar-hide w-full max-w-7xl mx-auto justify-start md:justify-center px-4">
          {technologies.map((tech) => (
            <span
              key={tech.name}
              className={`flex-shrink-0 flex items-center gap-3 text-[13px] sm:text-[14px] font-semibold px-6 py-3 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 ease-out cursor-default select-none transform-gpu will-change-transform ${tech.hoverClass}`}
            >
              {tech.icon}
              <span>{tech.name}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TechStack;
