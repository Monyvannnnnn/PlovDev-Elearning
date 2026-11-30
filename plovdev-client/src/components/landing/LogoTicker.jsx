import React from 'react';
import { motion } from 'framer-motion';

const logos = [
  "Google", "Microsoft", "Amazon", "Meta", "Netflix", "Spotify",
  "Google", "Microsoft", "Amazon", "Meta", "Netflix", "Spotify" // Duplicated for infinite scroll
];

const LogoTicker = () => {
  return (
    <section className="bg-[#0A0A0A] py-10 border-y border-white/5 overflow-hidden">
      <div className="container mx-auto px-6 mb-6">
        <p className="text-center text-white/40 text-sm font-medium tracking-wider uppercase">
          Empowering teams at world-class companies
        </p>
      </div>
      
      <div className="relative flex overflow-x-hidden group">
        {/* Gradient Masks for fading edges */}
        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#0A0A0A] to-transparent z-10"></div>
        <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#0A0A0A] to-transparent z-10"></div>

        <motion.div 
          className="flex whitespace-nowrap gap-16 md:gap-24 items-center px-8"
          animate={{ x: [0, -1035] }}
          transition={{
            repeat: Infinity,
            ease: "linear",
            duration: 20
          }}
        >
          {logos.map((logo, index) => (
            <div key={index} className="text-2xl md:text-3xl font-bold text-white/20 hover:text-white/40 transition-colors cursor-default">
              {logo}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default LogoTicker;
