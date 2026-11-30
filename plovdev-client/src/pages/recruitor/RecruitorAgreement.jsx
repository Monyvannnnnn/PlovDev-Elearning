import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Briefcase, 
  Check, 
  ChevronRight, 
  ChevronLeft,
  ShieldCheck,
  CheckCircle2,
  Users
} from 'lucide-react';
import NavbarAfterLogin from '../../components/layout/NavbarAfterLogin';
import { useAuth } from '../../hooks/useAuth';
import { updateUserProfileService } from '../../services/Profile.service';

const RecruitorAgreement = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Step State
  // 0: Welcome, 1: Agreement & Notice, 2: Confirmation
  const [step, setStep] = useState(0);

  // Single Compliance Checkpoint
  const [termsConfirm, setTermsConfirm] = useState(false);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

  const scrollRef = useRef(null);

  // Scroll to bottom handler
  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    // 15px tolerance for different screen scaling / zoom levels
    if (scrollHeight - scrollTop - clientHeight <= 15) {
      setHasScrolledToBottom(true);
    }
  };

  // Check if terms are scrollable, auto-approve if no scrollbar is needed
  useEffect(() => {
    if (step === 1 && scrollRef.current) {
      const { scrollHeight, clientHeight } = scrollRef.current;
      if (scrollHeight <= clientHeight) {
        setHasScrolledToBottom(true);
      }
    }
  }, [step]);

  // Check if recruiter setup is already completed (localStorage or DB flag)
  useEffect(() => {
    if (user) {
      const localFlag = localStorage.getItem(`recruiter_setup_completed_${user.id}`) === 'true';
      const dbFlag = user.userProfile?.recruiter_setup_completed === true;
      if (localFlag || dbFlag) {
        navigate('/recruiter');
      }
    }
  }, [navigate, user]);

  const handleNext = () => {
    setStep(prev => Math.min(prev + 1, 2));
  };

  const handleBack = () => {
    setStep(prev => Math.max(prev - 1, 0));
  };

  const saveRecruiterStatusToDb = async () => {
    try {
      const formData = new FormData();
      formData.append('recruiter_setup_completed', 'true');
      await updateUserProfileService(formData);
    } catch (err) {
      console.error("Failed to save recruiter status to database:", err);
    }
  };

  const handleCompleteSetup = async () => {
    if (user) {
      localStorage.setItem(`recruiter_setup_completed_${user.id}`, 'true');
    }
    await saveRecruiterStatusToDb();
    navigate('/recruiter');
  };

  const handleCreateJob = async () => {
    if (user) {
      localStorage.setItem(`recruiter_setup_completed_${user.id}`, 'true');
    }
    await saveRecruiterStatusToDb();
    navigate('/recruiter/createjob');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black flex flex-col font-sans pt-28 pb-16">
      <NavbarAfterLogin />
      
      <div className="flex-1 flex flex-col items-center justify-center px-4">
        
        {/* Form Wizard Container */}
        <div className="bg-white dark:bg-neutral-950 rounded-3xl shadow-xl w-full max-w-[550px] border border-slate-100 dark:border-neutral-900 overflow-hidden transition-all duration-300">
          
          {/* STEP 0: WELCOME SCREEN */}
          {step === 0 && (
            <div>
              {/* Top Banner Graphic */}
              <div className="relative bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-950 h-64 flex items-center justify-center overflow-hidden border-b border-slate-100 dark:border-neutral-900">
                {/* Decorative elements */}
                <div className="absolute -top-10 -left-10 w-36 h-36 bg-amber-200/40 dark:bg-yellow-500/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-10 -right-10 w-36 h-36 bg-orange-200/40 dark:bg-yellow-500/10 rounded-full blur-2xl" />
                
                {/* SVG Illustration resembling recruiter screen */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="relative w-44 h-44 bg-white dark:bg-black rounded-2xl shadow-lg border border-amber-100 dark:border-yellow-500/20 p-4 flex flex-col items-center justify-center">
                    {/* Badge */}
                    <div className="absolute -top-3 -right-3 bg-amber-400 dark:bg-yellow-500 text-white dark:text-black rounded-full p-2 shadow-md animate-bounce">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    {/* Character avatar */}
                    <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-yellow-500/10 border border-amber-200 dark:border-yellow-500/20 flex items-center justify-center overflow-hidden mb-3">
                      <Users className="w-10 h-10 text-amber-600 dark:text-yellow-400" />
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div className="w-[70%] h-full bg-amber-400 dark:bg-yellow-500 rounded-full" />
                    </div>
                    <div className="w-[50%] h-1.5 bg-slate-100 dark:bg-neutral-800 rounded-full mt-2" />
                  </div>
                </div>
              </div>
              
              {/* Welcome Content */}
              <div className="p-8">
                <div className="text-center mb-8">
                  <h1 className="text-[26px] font-black text-slate-800 dark:text-yellow-400 leading-tight">
                    Start Hiring on Our Platform
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed max-w-sm mx-auto">
                    Before you can post jobs and find the right candidates, you need to complete a few quick steps.
                  </p>
                </div>

                 {/* Bullet Points */}
                <div className="space-y-5 mb-8">
                  <div className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-yellow-500/10 border border-amber-200/50 dark:border-yellow-500/20 flex items-center justify-center text-amber-600 dark:text-white flex-shrink-0">
                      <Briefcase className="w-5 h-5 text-amber-600 dark:text-white dark-white-icon" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Post Jobs & Find Candidates</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Reach thousands of qualified job seekers instantly.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-yellow-500/10 border border-amber-200/50 dark:border-yellow-500/20 flex items-center justify-center text-amber-600 dark:text-white flex-shrink-0">
                      <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-white dark-white-icon" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Follow Hiring Policies</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Keep our community safe, secure, and professional.</p>
                    </div>
                  </div>

                </div>

                {/* Action button */}
                <button
                  onClick={handleNext}
                  className="w-full py-4 bg-amber-500 hover:bg-amber-600 dark:bg-yellow-400 dark:hover:bg-yellow-500 text-white dark:text-black font-bold text-base rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <span>Get Started</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
                <p className="text-center text-xs text-slate-400 dark:text-neutral-500 mt-4 font-medium">
                  It only takes a few minutes.
                </p>
              </div>
            </div>
          )}

          {/* STEP 1: AGREEMENT & NOTICE (CONSOLIDATED) */}
          {step === 1 && (
            <div className="p-8 animate-entrance flex flex-col h-full">
              <div className="mb-6 text-center">
                <h2 className="text-2xl font-black text-slate-800 dark:text-yellow-400">Recruiter Terms</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Please read and agree to our core terms to continue.</p>
              </div>

              {/* Elegant scrollable legal viewer with full document */}
              <div 
                ref={scrollRef}
                onScroll={handleScroll}
                className="border border-slate-200 dark:border-neutral-900 bg-slate-50 dark:bg-black rounded-2xl p-6 max-h-96 overflow-y-auto text-sm text-slate-700 dark:text-slate-300 space-y-6 shadow-inner pr-3 scrollbar-thin"
              >
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-yellow-400 text-[15px] mb-2 pb-1.5 border-b border-slate-200 dark:border-neutral-900">
                    1. Introduction & Acceptance
                  </h3>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400 mb-3 font-normal">
                    Welcome to PlovDev. By registering as a Recruiter and utilizing our platform to post job openings, source candidates, or manage applications, you agree to comply with and be bound by these Recruiter Terms and Conditions ("Agreement"). This Agreement forms a legally binding contract between you (on behalf of your organization) and PlovDev. If you do not agree to these terms, you must not use recruiter services.
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-500 dark:text-slate-400 font-medium text-[13px]">
                    <li>Applies to all recruiters, HR agencies, and company representatives.</li>
                    <li>Acceptance occurs upon account creation or setup completion.</li>
                    <li>Terms may be updated periodically; continued usage implies agreement.</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-yellow-400 text-[15px] mb-2 pb-1.5 border-b border-slate-200 dark:border-neutral-900">
                    2. Employer Verification & Profile Integrity
                  </h3>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400 mb-3 font-normal">
                    To protect job seekers and maintain a trustworthy marketplace, PlovDev enforces strict account verification standards. As a recruiter, you must provide authentic, verifiable company details.
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-500 dark:text-slate-400 font-medium text-[13px]">
                    <li>You must represent a legally registered business or organization.</li>
                    <li>All profile fields including Company Name, Website, Logo, and Domain-verified email must be accurate and truthful.</li>
                    <li>PlovDev reserves the right to request proof of business registration or corporate email verification.</li>
                    <li>Misrepresentation of employer identity or pretending to recruit for a company you do not represent will lead to immediate account termination.</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-yellow-400 text-[15px] mb-2 pb-1.5 border-b border-slate-200 dark:border-neutral-900">
                    3. Job Posting & Content Policies
                  </h3>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400 mb-3 font-normal">
                    All job postings must correspond to active, genuine employment opportunities. We enforce zero tolerance for fake, misleading, or deceptive recruitment advertisements.
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-500 dark:text-slate-400 font-medium text-[13px]">
                    <li><strong className="text-slate-700 dark:text-slate-300">No applicant fees:</strong> Under no circumstances may recruiters charge job seekers fees for applications, training, background checks, or onboarding.</li>
                    <li>No MLM (multi-level marketing), business opportunities, or commission-only schemes unless explicitly declared and approved.</li>
                    <li>Accurate descriptions: Postings must clearly state the job description, required qualifications, compensation ranges, and location details.</li>
                    <li>Resumes farming: Do not post generic or mock job listings solely for the purpose of collecting candidate databases or farming contact details.</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-yellow-400 text-[15px] mb-2 pb-1.5 border-b border-slate-200 dark:border-neutral-900">
                    4. Equal Opportunity & Fair Hiring
                  </h3>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400 mb-3 font-normal">
                    PlovDev is committed to providing a discrimination-free hiring environment. Recruiters must adhere to all applicable national and international labor laws.
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-500 dark:text-slate-400 font-medium text-[13px]">
                    <li>Equal Opportunity: Job descriptions and screening practices must not discriminate based on race, gender, religion, age, disability, sexual orientation, or national origin.</li>
                    <li>Recruiters must comply with all equal opportunity employment rules and fair hiring regulations.</li>
                    <li>Job listings that contain offensive language, biased requirements, or discriminatory screening questions will be removed immediately.</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-yellow-400 text-[15px] mb-2 pb-1.5 border-b border-slate-200 dark:border-neutral-900">
                    5. Candidate Data Privacy & Security
                  </h3>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400 mb-3 font-normal">
                    Candidate applications, profiles, and resumes contain sensitive personal data. Recruiters act as independent data controllers and must ensure strict confidentiality.
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-500 dark:text-slate-400 font-medium text-[13px]">
                    <li>Data usage: Candidate information must be used strictly for evaluation purposes for the specific job posting listed.</li>
                    <li>No selling: You may not sell, trade, or distribute candidate resumes or contact info to any third-party marketing databases.</li>
                    <li>Security: Ensure that candidate resumes and profiles are stored securely and accessed only by authorized team members.</li>
                    <li>GDPR/CCPA: Comply with all applicable data privacy laws, and respect requests from candidates to delete their profile details or applications.</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-yellow-400 text-[15px] mb-2 pb-1.5 border-b border-slate-200 dark:border-neutral-900">
                    6. Platform Misuse & Termination
                  </h3>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400 mb-3 font-normal">
                    Recruiter accounts must be used for genuine recruitment purposes. PlovDev reserves the right to manage recruiter profiles and enforce platform policies.
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-500 dark:text-slate-400 font-medium text-[13px]">
                    <li>Fees paid for job listings or recruitment upgrades are non-refundable unless specified.</li>
                    <li>Account suspension: PlovDev may remove postings or suspend accounts violating these standards at any time.</li>
                    <li>Inactive accounts and expired job listings will be archived after 90 days of inactivity.</li>
                  </ul>
                </div>
              </div>

              {/* Single Checkbox Agreement Checkpoint */}
              <label className={`flex items-start gap-3 mt-6 select-none ${hasScrolledToBottom ? 'cursor-pointer group' : 'cursor-not-allowed opacity-60'}`}>
                <input 
                  type="checkbox" 
                  checked={termsConfirm}
                  disabled={!hasScrolledToBottom}
                  onChange={(e) => setTermsConfirm(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-5 h-5 rounded border flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-150 ${
                  !hasScrolledToBottom 
                    ? 'border-slate-200 dark:border-neutral-900 bg-slate-100 dark:bg-neutral-900 text-slate-300 dark:text-neutral-700' 
                    : termsConfirm 
                      ? 'bg-amber-500 dark:bg-yellow-500 border-amber-500 dark:border-yellow-500 text-white dark:text-black' 
                      : 'border-slate-300 dark:border-neutral-800 bg-white dark:bg-black group-hover:border-amber-400 dark:group-hover:border-yellow-500'
                }`}>
                  {termsConfirm && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-semibold leading-normal transition-colors ${hasScrolledToBottom ? 'text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-white' : 'text-slate-400 dark:text-slate-600'}`}>
                    I agree to the PlovDev recruiter terms of service, hiring policies, and candidate data rules.
                  </span>
                  {!hasScrolledToBottom && (
                    <span className="text-[10px] text-amber-600 dark:text-yellow-500 font-bold mt-1">
                      (Please scroll to the bottom of the terms document to unlock)
                    </span>
                  )}
                </div>
              </label>

              {/* Bottom Buttons */}
              <div className="flex items-center justify-between mt-8 pt-4 border-t border-slate-100 dark:border-neutral-900">
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1.5 py-3.5 px-6 rounded-xl text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-neutral-900 transition-colors text-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  disabled={!termsConfirm}
                  onClick={handleNext}
                  className={`flex items-center gap-1.5 py-3.5 px-7 rounded-xl font-bold text-sm shadow-md transition-all duration-200 ${termsConfirm ? 'bg-amber-500 dark:bg-yellow-400 hover:bg-amber-600 dark:hover:bg-yellow-500 text-white dark:text-black' : 'bg-slate-100 dark:bg-neutral-900 text-slate-400 dark:text-neutral-600 cursor-not-allowed shadow-none'}`}
                >
                  <span>Agree & Continue</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: CONFIRMATION (YOU'RE ALL SET!) */}
          {step === 2 && (
            <div className="p-8 text-center flex flex-col items-center animate-entrance">
              
              {/* Checkmark Icon Graphic */}
              <div className="w-20 h-20 bg-green-50 dark:bg-yellow-500/10 rounded-full flex items-center justify-center mb-6 relative">
                <div className="absolute inset-0 rounded-full border border-green-200 dark:border-yellow-500/20 animate-ping opacity-75" style={{ animationDuration: '2.5s' }} />
                <div className="absolute -inset-2 rounded-full border border-green-100 dark:border-yellow-500/10 animate-pulse" />
                <CheckCircle2 className="w-10 h-10 text-green-500 dark:text-yellow-400" />
              </div>

              <h2 className="text-[26px] font-black text-slate-800 dark:text-yellow-400 leading-tight">
                You're All Set!
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                You have successfully completed the recruiter setup.
              </p>

              {/* Key actions / benefits list */}
              <div className="w-full bg-slate-50 dark:bg-neutral-950 border border-slate-100 dark:border-neutral-900 rounded-2xl p-5 my-8 text-left space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3.5 h-3.5 text-green-600 dark:text-yellow-400 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">You can now post job openings.</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3.5 h-3.5 text-green-600 dark:text-yellow-400 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Reach qualified candidates faster.</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3.5 h-3.5 text-green-600 dark:text-yellow-400 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Manage your jobs and applications easily.</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full space-y-3">
                <button
                  onClick={handleCreateJob}
                  className="w-full py-4 bg-amber-500 hover:bg-amber-600 dark:bg-yellow-400 dark:hover:bg-yellow-500 text-white dark:text-black font-bold text-base rounded-2xl shadow-md transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <span>Create Your First Job</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
                
                <button
                  onClick={handleCompleteSetup}
                  className="w-full py-3.5 bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-neutral-900 border border-slate-200 dark:border-neutral-900 text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white font-bold text-sm rounded-2xl transition-colors duration-200"
                >
                  Go to Dashboard
                </button>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default RecruitorAgreement;

