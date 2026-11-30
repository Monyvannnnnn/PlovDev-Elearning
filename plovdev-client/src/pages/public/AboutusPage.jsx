import React from 'react'
import Aboutimage from "../../assets/icons/IMG_8190.png"
import HeroSectionCard from '../../components/layout/HeroSectionCard'
import BenefitBar from '../../components/about/BenefitBar'
import ValueSection from '../../components/about/ValueSection'
import TechStack from '../../components/about/TechStack'
import Member from '../../components/about/Member'
import TotalCard from '../../components/layout/TotalCard'
const AboutusPage = () => {
  return (
    <div className=' m-[auto] p-[auto] mt-28  '>
     
     <HeroSectionCard 
      Title1="About" 
      Title2 ="PlovDev" 
      Subtitle= "We are on a mission to make quality tech education accessible to everyone, everywhere."
      body="PlovDev is a structured learning platform for beginner junior and developer. We create practical, project based courses that help you build
real skill and become job-ready." 
        img={Aboutimage} 
        bgPosition="center 65%"

        marque1="We dont't teach theory. We train creators."
        marque2="Not just courses - real skills that get you hired."
        marque3="Your journey from zero to job-ready starts here."
        marque4="Learn by doing. Build real projects. Land your dream job."
        marque5="Join 100,000+ learners building real skills with PlovDev."
        marque6="From beginner to job-ready - PlovDev is your path to a tech career."

        />

        <BenefitBar />
        <TotalCard />
        <ValueSection />
        <TechStack />
        <Member />

        {/* Premium Call-to-Action Section at Bottom */}
        <section className="py-20 w-full overflow-hidden text-center mt-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200/40 select-none">
              Get Started
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mt-5 mb-3 tracking-tight select-none">
              Ready to start your coding journey?
            </h2>
            <p className="text-slate-500 max-w-xl mx-auto text-base select-none">
              Join thousands of learners building practical, project-based skills and landing tech jobs with PlovDev.
            </p>
            <div className="flex justify-center mt-8">
              <a 
                href="/courses" 
                className="inline-flex items-center gap-3 text-[14px] font-semibold px-8 py-3.5 rounded-xl bg-white border border-amber-500 text-amber-500 hover:bg-amber-500 hover:text-white hover:border-amber-500 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 select-none"
              >
                Explore Courses
              </a>
            </div>
          </div>
        </section>
  </div>
  )
}

export default AboutusPage