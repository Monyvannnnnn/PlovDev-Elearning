import React from 'react';
import { motion } from 'framer-motion';
import { Mail } from 'lucide-react';

const SignUpCard = () => {
  return (
    <section className="bg-[#0A0A0A] py-32 relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGcgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iMC4wNSIgZmlsbD0ibm9uZSI+PHBhdGggZD0iTTAgNjBoNjBNNjAgMGY2MCIvPjwvZz48L3N2Zz4=')] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_20%,transparent_100%)]"></div>
      
      <div className="container mx-auto px-6 relative z-10 flex justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, type: 'spring', bounce: 0.4 }}
          className="w-full max-w-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-10 md:p-14 rounded-[3rem] shadow-[0_0_100px_rgba(163,255,18,0.05)] text-center relative"
        >
          {/* Subtle glow behind card */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-[#A3FF12]/10 blur-[100px] -z-10 rounded-full"></div>

          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Ready to level up?
          </h2>
          <p className="text-white/60 mb-10 text-lg max-w-md mx-auto">
            Join 100,000+ developers building the future of the web. Try it free for 14 days.
          </p>

          <div className="flex flex-col gap-4 max-w-sm mx-auto">
            <button className="h-14 w-full rounded-2xl bg-white text-[#0A0A0A] font-bold flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors">
              <svg viewBox="0 0 24 24" className="w-5 h-5">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-white/10"></div>
              <span className="flex-shrink-0 mx-4 text-white/30 text-sm">or</span>
              <div className="flex-grow border-t border-white/10"></div>
            </div>

            <button className="h-14 w-full rounded-2xl bg-[#A3FF12] text-[#0A0A0A] font-bold flex items-center justify-center gap-2 hover:bg-[#8ee60e] transition-colors shadow-[0_0_30px_rgba(163,255,18,0.2)]">
              <Mail size={20} />
              Sign up with Email
            </button>
          </div>

          <p className="text-white/40 text-xs mt-8">
            By joining, you agree to our Terms of Service and Privacy Policy.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default SignUpCard;
