import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Play, Star, TrendingUp, Award, BarChart3 } from 'lucide-react';

const ModernHero = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <section className="relative min-h-[90vh] bg-[#0A0A0A] overflow-hidden flex items-center pt-20 pb-16">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      
      {/* Glowing Orbs */}
      <motion.div 
        animate={{ 
          x: mousePosition.x * -20,
          y: mousePosition.y * -20,
        }}
        className="absolute top-0 right-1/4 w-[40rem] h-[40rem] bg-[#A3FF12]/10 rounded-full blur-[120px] pointer-events-none"
      />
      <motion.div 
        animate={{ 
          x: mousePosition.x * 30,
          y: mousePosition.y * 30,
        }}
        className="absolute bottom-0 left-1/4 w-[30rem] h-[30rem] bg-[#A3FF12]/5 rounded-full blur-[100px] pointer-events-none"
      />

      <div className="container mx-auto px-6 relative z-10 max-w-7xl">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-8 items-center">
          
          {/* Left Column - Content */}
          <div className="max-w-2xl">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/80 text-sm mb-8 backdrop-blur-md"
            >
              <div className="w-2 h-2 rounded-full bg-[#A3FF12] animate-pulse"></div>
              Trusted by 100,000+ learners worldwide
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-6 leading-[1.1]"
            >
              Build Your Future With <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#A3FF12] to-emerald-400">
                In-Demand Skills
              </span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-lg text-white/60 mb-10 max-w-xl leading-relaxed"
            >
              Master the exact technologies top companies use. Interactive courses, real-world projects, and a community of ambitious developers.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <button className="h-14 px-8 rounded-full bg-[#A3FF12] text-[#0A0A0A] font-semibold flex items-center justify-center gap-2 hover:bg-[#8ee60e] transition-colors shadow-[0_0_40px_rgba(163,255,18,0.3)]">
                Start Learning Now
                <ChevronRight size={20} />
              </button>
              <button className="h-14 px-8 rounded-full bg-white/5 text-white font-semibold flex items-center justify-center gap-2 border border-white/10 hover:bg-white/10 transition-colors backdrop-blur-sm">
                <Play size={20} className="fill-white/80" />
                Watch Demo
              </button>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="mt-10 flex items-center gap-4 text-white/50 text-sm"
            >
              <div className="flex -space-x-3">
                <img src="https://i.pravatar.cc/100?img=1" className="w-10 h-10 rounded-full border-2 border-[#0A0A0A]" alt="user" />
                <img src="https://i.pravatar.cc/100?img=2" className="w-10 h-10 rounded-full border-2 border-[#0A0A0A]" alt="user" />
                <img src="https://i.pravatar.cc/100?img=3" className="w-10 h-10 rounded-full border-2 border-[#0A0A0A]" alt="user" />
                <img src="https://i.pravatar.cc/100?img=4" className="w-10 h-10 rounded-full border-2 border-[#0A0A0A]" alt="user" />
              </div>
              <p>Joined by <span className="text-white font-medium">10,000+</span> this month</p>
            </motion.div>
          </div>

          {/* Right Column - Mockups */}
          <div className="relative lg:h-[600px] flex items-center justify-center lg:justify-end">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              transition={{ duration: 0.8, type: 'spring' }}
              style={{
                rotateX: mousePosition.y * 5,
                rotateY: mousePosition.x * 5,
              }}
              className="relative w-full max-w-md perspective-1000"
            >
              {/* Main Dashboard Card */}
              <div className="relative z-20 bg-[#141414]/80 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-6 shadow-2xl">
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h3 className="text-white font-medium">Your Progress</h3>
                    <p className="text-white/50 text-sm">Frontend Architecture</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-[#A3FF12]/10 flex items-center justify-center">
                    <TrendingUp className="text-[#A3FF12]" size={24} />
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">React Hooks</span>
                      <span className="text-[#A3FF12]">100%</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-[#A3FF12] w-full rounded-full"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">State Management</span>
                      <span className="text-[#A3FF12]">75%</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-[#A3FF12] w-3/4 rounded-full"></div>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex gap-4 items-center">
                  <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <Award className="text-purple-400" size={20} />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">Advanced Patterns Unlocked</p>
                    <p className="text-white/50 text-xs">Keep up the great work!</p>
                  </div>
                </div>
              </div>

              {/* Floating Element 1 - Stats */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-12 top-10 z-30 bg-[#1C1C1C]/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-xl hidden md:flex items-center gap-4"
              >
                <div className="p-2 bg-[#A3FF12]/20 rounded-xl">
                  <BarChart3 className="text-[#A3FF12]" size={20} />
                </div>
                <div>
                  <p className="text-white font-bold">14.2k</p>
                  <p className="text-white/50 text-xs">XP Earned</p>
                </div>
              </motion.div>

              {/* Floating Element 2 - Star */}
              <motion.div 
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-8 bottom-20 z-30 bg-[#1C1C1C]/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-xl hidden md:flex flex-col gap-2"
              >
                <div className="flex text-[#A3FF12] gap-1">
                  <Star size={14} className="fill-[#A3FF12]" />
                  <Star size={14} className="fill-[#A3FF12]" />
                  <Star size={14} className="fill-[#A3FF12]" />
                  <Star size={14} className="fill-[#A3FF12]" />
                  <Star size={14} className="fill-[#A3FF12]" />
                </div>
                <p className="text-white/80 text-xs font-medium">4.9/5 Course Rating</p>
              </motion.div>
            </motion.div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default ModernHero;
