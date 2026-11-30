import React from 'react';
import { motion } from 'framer-motion';
import { Terminal, Layout, Cpu, Database, Cloud, Lock } from 'lucide-react';

const features = [
  {
    icon: Terminal,
    title: 'Advanced React Patterns',
    desc: 'Master Hooks, Context, and Performance optimization techniques used by Senior Engineers.'
  },
  {
    icon: Layout,
    title: 'Modern UI/UX Design',
    desc: 'Learn to build stunning interfaces with Tailwind CSS and Framer Motion.'
  },
  {
    icon: Cpu,
    title: 'AI Integration',
    desc: 'Implement OpenAI, Claude, and open-source models into your web applications.'
  },
  {
    icon: Database,
    title: 'Backend Architecture',
    desc: 'Design scalable APIs with Node.js, Express, and PostgreSQL databases.'
  },
  {
    icon: Cloud,
    title: 'DevOps & Deployment',
    desc: 'Automate deployments with GitHub Actions, Docker, and AWS services.'
  },
  {
    icon: Lock,
    title: 'Security Best Practices',
    desc: 'Secure your apps against common vulnerabilities like XSS, CSRF, and SQLi.'
  }
];

const FeaturesGrid = () => {
  return (
    <section className="bg-[#0A0A0A] py-24 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60rem] h-[40rem] bg-[#A3FF12]/5 rounded-[100%] blur-[120px] pointer-events-none"></div>

      <div className="container mx-auto px-6 relative z-10 max-w-7xl">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-bold text-white mb-6"
          >
            Everything you need to become a <span className="text-[#A3FF12]">10x Developer</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-white/60 text-lg"
          >
            Comprehensive curriculum designed by industry experts. Stop watching tutorials and start building real-world applications.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="group relative p-8 rounded-[2rem] bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300"
              >
                {/* Hover Glow Effect */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#A3FF12]/0 to-[#A3FF12]/0 group-hover:from-[#A3FF12]/5 group-hover:to-transparent rounded-[2rem] transition-colors duration-500 pointer-events-none"></div>
                
                <div className="w-14 h-14 rounded-2xl bg-[#141414] border border-white/10 flex items-center justify-center mb-6 group-hover:border-[#A3FF12]/30 group-hover:shadow-[0_0_20px_rgba(163,255,18,0.2)] transition-all duration-300">
                  <Icon className="text-white/80 group-hover:text-[#A3FF12] transition-colors" size={28} />
                </div>
                
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-white/50 leading-relaxed">
                  {feature.desc}
                </p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesGrid;
