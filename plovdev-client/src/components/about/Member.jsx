import React from 'react'
import imgMunyvann from '../../assets/MemberImage/Chhourn CryMunyvannmunyvann.jpg'
import imgSreypic from '../../assets/MemberImage/Hap Sreypich.jpg'
import imgUdom from '../../assets/MemberImage/Horn Udom.png'
import imgLyheng from '../../assets/MemberImage/Oun Lyheng.jpg'
import imgKimsour from '../../assets/MemberImage/Sok Kimsour.jpg'

const TeamMemberCard = ({ member }) => {
  return (
    <div className="relative w-full max-w-[300px] h-[390px]">
      <div className="group relative bg-white dark:bg-slate-900/40 rounded-3xl border border-slate-100 dark:border-slate-800/80 shadow-sm hover:shadow-xl hover:shadow-yellow-400/5 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] w-full h-full overflow-hidden flex flex-col justify-between p-4">
        
        {/* Front Content */}
        <div className="flex flex-col h-full justify-between">
          <div>
            {/* Framed Image Cover */}
            <div className="relative aspect-square w-full overflow-hidden bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-150/50 dark:border-slate-800/50">
              <img 
                src={member.img} 
                alt={member.name} 
                className={`w-full h-full object-cover transition-transform duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105 ${member.imgPosition || 'object-top'}`}
              />
            </div>

            {/* Card Content */}
            <div className="pt-4 text-left">
              {/* Name */}
              <h3 className="text-[16px] font-extrabold text-slate-800 dark:text-white leading-snug font-outfit transition-colors duration-300 group-hover:text-yellow-500">
                {member.name}
              </h3>

              {/* Role */}
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 mt-1 mb-3 uppercase tracking-wider font-jakarta">
                {member.role}
              </p>

              {/* Skills Badges */}
              <div className="flex flex-wrap gap-1.5">
                {member.skills.map((skill) => (
                  <span 
                    key={skill}
                    className="text-[9px] font-semibold px-2.5 py-1 rounded-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/80 text-slate-600 dark:text-slate-400"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Smooth Slide-Up Details Overlay */}
        <div className="absolute inset-0 bg-[#0f172a]/65 dark:bg-[#131313]/65 backdrop-blur-lg p-6 text-white flex flex-col justify-between translate-y-full group-hover:translate-y-0 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] z-20">
          <div>
            <span className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest block mb-1.5">Responsibilities</span>
            <h4 className="text-lg font-black text-white mb-2 leading-tight font-outfit">{member.name}</h4>
            <div className="text-[12px] text-white leading-relaxed font-medium font-inter">
              {member.description}
            </div>
          </div>
          
          <div className="border-t border-slate-800/80 pt-4">
            <span className="text-[10px] font-semibold text-slate-400 block mb-2">Focus Tech:</span>
            <div className="flex flex-wrap gap-1.5">
              {member.skills.map((skill) => (
                <span key={skill} className="text-[9px] px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700/60 text-slate-350 font-medium">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

const Member = () => {
  const team = [
    {
      name: "Hap Sreypich",
      role: "UI/UX Designer",
      img: imgSreypic,
      skills: ["Figma", "UX Research", "Prototyping"],
      description: "Conducts UX research and translates user insights into wireframes, high-fidelity mockups, and interactive prototypes using Figma. Shapes the overall user journey and visual design language to make learning intuitive.",
      imgPosition: "object-center"
    },
    {
      name: "Horn Udom",
      role: "Frontend Developer",
      img: imgUdom,
      skills: ["React", "Tailwind", "UI Design"],
      description: "Responsible for building and maintaining user-facing features using React and Tailwind CSS. Focuses on implementing responsive UI designs, optimizing client-side performance, and ensuring a seamless, pixel-perfect user experience across all devices.",
      imgPosition: "object-[center_25%]"
    },
    {
      name: "Chhourn Crymunyvann",
      role: "Backend Developer",
      img: imgMunyvann,
      skills: ["Node.js", "Express", "PostgreSQL"],
      description: "Leads the server-side development using Node.js and Express. Responsible for designing secure RESTful APIs, structuring databases with PostgreSQL, and managing server deployment to ensure fast and reliable application data flows."
    },
    {
      name: "Oun Lyheng",
      role: "Full Stack Developer",
      img: imgLyheng,
      skills: ["React", "Node.js", "PostgreSQL"],
      description: "Coordinates end-to-end features, bridging frontend React interfaces and backend Node.js APIs. Responsible for designing robust database schemas with PostgreSQL, managing state integration, and ensuring full-stack security and functionality."
    },
    {
      name: "Sok Kimsour",
      role: "DevOps Engineer",
      img: imgKimsour,
      skills: ["AWS", "CI/CD"],
      description: "Manages deployment automation and system operations. Responsible for orchestrating cloud infrastructure on AWS, and configuring robust CI/CD pipelines to ensure continuous integration."
    }
  ];

  return (
    <section className="py-20 w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200/40">
            Meet Our Team
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mt-5 mb-3 tracking-tight">
            The Minds Behind PlovDev
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto text-base">
            Meet our dedicated team of developers and designers building the future of tech education.
          </p>
        </div>

        {/* 2 + 3 Centered Grid Layout */}
        <div className="flex flex-col gap-8 md:gap-10 items-center justify-center">
          
          {/* Row 1: 2 Members Centered */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-8 w-full max-w-3xl">
            {team.slice(0, 2).map((member) => (
              <div key={member.name} className="flex justify-center w-full max-w-[300px]">
                <TeamMemberCard member={member} />
              </div>
            ))}
          </div>

          {/* Row 2: 3 Members Centered */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-8 w-full max-w-5xl">
            {team.slice(2, 5).map((member) => (
              <div key={member.name} className="flex justify-center w-full max-w-[300px]">
                <TeamMemberCard member={member} />
              </div>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
};

export default Member;