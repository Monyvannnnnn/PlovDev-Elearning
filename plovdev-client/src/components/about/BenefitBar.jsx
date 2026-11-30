import React from "react";
import { MdOutlineComputer } from "react-icons/md";
import { IoMdTime } from "react-icons/io";
import { PiBagSimpleBold } from "react-icons/pi";
import { BsMenuApp } from "react-icons/bs";
import { BiSupport } from "react-icons/bi";

const BenefitBar = () => {
  return (
    <>
      <style>{`
        .benefit-item:hover .benefit-clock {
          animation: spin-360 0.9s ease-in-out;
        }
        .benefit-item:hover .benefit-briefcase {
          animation: lift-bounce 0.6s ease-in-out;
        }
        .benefit-item:hover .benefit-cards {
          animation: fan-out 0.45s ease-in-out;
        }
        .benefit-item:hover .benefit-headphone {
          animation: headphone-rock 0.8s ease-in-out infinite;
        }
        @keyframes spin-360 {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes lift-bounce {
          0% { transform: translateY(0); }
          35% { transform: translateY(-5px); }
          70% { transform: translateY(2px); }
          100% { transform: translateY(0); }
        }
        @keyframes fan-out {
          0% { transform: translateX(0) scale(1); }
          50% { transform: translateX(4px) scale(1.06); }
          100% { transform: translateX(0) scale(1); }
        }
        @keyframes headphone-rock {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-6deg); }
          75% { transform: rotate(6deg); }
        }
      `}</style>
      <div className="mt-20 px-4 md:px-8 max-w-7xl mx-auto text-center grid grid-cols-5 max-sm:grid-cols-2 max-md:grid-cols-3 max-lg:grid-cols-4 gap-6 md:gap-8">
        
        {/* Item 1 */}
        <div className="benefit-item group cursor-pointer bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 md:p-6 transition-all duration-300 hover:shadow-xl hover:shadow-yellow-400/5 hover:border-yellow-400/60 dark:hover:border-yellow-400/50 hover:-translate-y-1.5 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-yellow-55 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-450 mb-5 relative transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm">
            <MdOutlineComputer className="text-3xl transition-transform duration-300 [transform:rotateX(0deg)]" />
          </div>
          <h3 className="font-bold text-sm md:text-base text-slate-800 dark:text-white mb-2 font-outfit">Expert-Led courses</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-inter">
            Learn from industry professionals and expert instructors.
          </p>
        </div>

        {/* Item 2 */}
        <div className="benefit-item group cursor-pointer bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 md:p-6 transition-all duration-300 hover:shadow-xl hover:shadow-yellow-400/5 hover:border-yellow-400/60 dark:hover:border-yellow-400/50 hover:-translate-y-1.5 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-yellow-55 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-450 mb-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm">
            <IoMdTime className="benefit-clock text-3xl origin-center" />
          </div>
          <h3 className="font-bold text-sm md:text-base text-slate-800 dark:text-white mb-2 font-outfit">Flexible Learning</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-inter">
            Study at your own pace, anytime and anywhere you want.
          </p>
        </div>

        {/* Item 3 */}
        <div className="benefit-item group cursor-pointer bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 md:p-6 transition-all duration-300 hover:shadow-xl hover:shadow-yellow-400/5 hover:border-yellow-400/60 dark:hover:border-yellow-400/50 hover:-translate-y-1.5 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-yellow-55 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-450 mb-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm">
            <PiBagSimpleBold className="benefit-briefcase text-3xl" />
          </div>
          <h3 className="font-bold text-sm md:text-base text-slate-800 dark:text-white mb-2 font-outfit">Practical Skill</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-inter">
            Courses designed to help you apply what you learn in real life.
          </p>
        </div>

        {/* Item 4 */}
        <div className="benefit-item group cursor-pointer bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 md:p-6 transition-all duration-300 hover:shadow-xl hover:shadow-yellow-400/5 hover:border-yellow-400/60 dark:hover:border-yellow-400/50 hover:-translate-y-1.5 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-yellow-55 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-450 mb-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm">
            <BsMenuApp className="benefit-cards text-3xl" />
          </div>
          <h3 className="font-bold text-sm md:text-base text-slate-800 dark:text-white mb-2 font-outfit">Diverse Topics</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-inter">
            Explore a wide range of subjects from tech and business to arts.
          </p>
        </div>

        {/* Item 5 */}
        <div className="benefit-item group cursor-pointer bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 md:p-6 transition-all duration-300 hover:shadow-xl hover:shadow-yellow-400/5 hover:border-yellow-400/60 dark:hover:border-yellow-400/50 hover:-translate-y-1.5 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-yellow-55 dark:bg-yellow-400/10 text-yellow-600 dark:text-yellow-450 mb-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm">
            <BiSupport className="benefit-headphone text-3xl origin-bottom" />
          </div>
          <h3 className="font-bold text-sm md:text-base text-slate-800 dark:text-white mb-2 font-outfit">Always Here to Help</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-inter">
            Our support team and community are always here for you.
          </p>
        </div>

      </div>
    </>
  );
};

export default BenefitBar;