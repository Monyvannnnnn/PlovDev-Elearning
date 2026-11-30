import React from 'react';
import { Link } from 'react-router-dom';

const JoinUsBanner = () => {
  return (
    <div 
      className="relative bg-black rounded-3xl border border-slate-800/80 overflow-hidden p-12 md:p-16 text-center mt-8 mb-12 select-none"
    >
      {/* Dark overlay to make text highly readable and add depth */}
      <div className="absolute inset-0 bg-slate-950/40 pointer-events-none" />



      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center gap-6 md:gap-8">
        {/* Stylized PlovDev Logo inspired by Codecademy, but without border */}
        <div className="flex items-center justify-center font-outfit text-3xl md:text-4xl font-black tracking-tight">
          <span className="text-white leading-none">
            &lt;/Plov
          </span>
          <span className="text-yellow-400 leading-none">
            Dev
          </span>
          <span className="text-white/60 leading-none ml-0.5">
            &gt;
          </span>
        </div>

        {/* CTA Heading text */}
        <h2 className="text-lg md:text-2xl font-medium text-slate-100 max-w-2xl leading-relaxed md:leading-relaxed font-sans px-4">
          Join the millions learning the tech skills needed to grow in their careers and build the lives they want.
        </h2>

        {/* Action Button */}
        <Link
          to="/signup"
          className="bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold py-3.5 px-8 rounded-lg text-sm md:text-base transition duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-yellow-500/10 no-underline whitespace-nowrap cursor-pointer"
        >
          Sign up — it's free
        </Link>
      </div>
    </div>
  );
};

export default JoinUsBanner;
