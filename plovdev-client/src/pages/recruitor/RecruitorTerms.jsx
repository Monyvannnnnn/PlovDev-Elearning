import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Printer, 
  HelpCircle,
  ShieldOff,
  X,
  Check,
  ChevronRight,
  FileText,
  CheckCircle,
  Star
} from 'lucide-react';

import { submitJobCloseFeedbackService } from '../../services/Job.service';
import { useAuth } from '../../hooks/useAuth';
import { updateUserProfileService } from '../../services/Profile.service';

const RecruitorTerms = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [showStopModal, setShowStopModal] = useState(false);
  const [surveyReason, setSurveyReason] = useState('');
  const [satisfactionRating, setSatisfactionRating] = useState(0);
  const [missingQualifications, setMissingQualifications] = useState([]);
  const [surveyNotes, setSurveyNotes] = useState('');
  const [surveySubmitting, setSurveySubmitting] = useState(false);
  const [surveyError, setSurveyError] = useState('');
  const [surveySuccess, setSurveySuccess] = useState(false);

  const handleStopRecruiter = () => {
    setShowStopModal(true);
    setSurveyReason('');
    setSatisfactionRating(0);
    setMissingQualifications([]);
    setSurveyNotes('');
    setSurveyError('');
    setSurveySuccess(false);
  };

  const handleCheckboxChange = (opt) => {
    setMissingQualifications(prev => 
      prev.includes(opt) ? prev.filter(item => item !== opt) : [...prev, opt]
    );
  };

  const confirmStopRecruiter = async (e) => {
    e.preventDefault();
    if (!surveyReason) {
      setSurveyError('Please select a reason for deactivating.');
      return;
    }

    setSurveySubmitting(true);
    setSurveyError('');

    try {
      await submitJobCloseFeedbackService({
        jobId: null,
        reason: surveyReason === 'Skipped survey' ? 'Recruiter Deactivation: Skipped survey' : surveyReason,
        satisfactionRating: satisfactionRating > 0 ? satisfactionRating : null,
        missingQualifications: missingQualifications,
        notes: surveyNotes
      });

      if (user) {
        localStorage.removeItem(`recruiter_setup_completed_${user.id}`);
        try {
          const formData = new FormData();
          formData.append('recruiter_setup_completed', 'false');
          await updateUserProfileService(formData);
        } catch (err) {
          console.error('Failed to update recruiter status in DB:', err);
        }
      }
      setSurveySuccess(true);
      setTimeout(() => {
        setShowStopModal(false);
        navigate('/');
        window.location.reload();
      }, 3000);
    } catch (err) {
      console.error('Failed to submit feedback or deactivate:', err);
      setSurveyError(err.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setSurveySubmitting(false);
    }
  };

  const handleSkipClick = () => {
    setSurveyReason('Skipped survey');
    setSatisfactionRating(0);
    setMissingQualifications([]);
    setSurveyNotes('Skipped');
  };

  const sections = useMemo(() => [
    {
      id: 'section-introduction',
      title: '1. Introduction & Acceptance',
      content: `Welcome to PlovDev. By registering as a Recruiter and utilizing our platform to post job openings, source candidates, or manage applications, you agree to comply with and be bound by these Recruiter Terms and Conditions ("Agreement"). This Agreement forms a legally binding contract between you (on behalf of your organization) and PlovDev. If you do not agree to these terms, you must not use recruiter services.`,
      bullets: [
        'Applies to all recruiters, HR agencies, and company representatives.',
        'Acceptance occurs upon account creation or setup completion.',
        'Terms may be updated periodically; continued usage implies agreement.'
      ]
    },
    {
      id: 'section-verification',
      title: '2. Employer Verification & Profile Integrity',
      content: `To protect job seekers and maintain a trustworthy marketplace, PlovDev enforces strict account verification standards. As a recruiter, you must provide authentic, verifiable company details.`,
      bullets: [
        'You must represent a legally registered business or organization.',
        'All profile fields including Company Name, Website, Logo, and Domain-verified email must be accurate and truthful.',
        'PlovDev reserves the right to request proof of business registration or corporate email verification.',
        'Misrepresentation of employer identity or pretending to recruit for a company you do not represent will lead to immediate account termination.'
      ]
    },
    {
      id: 'section-postings',
      title: '3. Job Posting & Content Policies',
      content: `All job postings must correspond to active, genuine employment opportunities. We enforce zero tolerance for fake, misleading, or deceptive recruitment advertisements.`,
      bullets: [
        'No applicant fees: Under no circumstances may recruiters charge job seekers fees for applications, training, background checks, or onboarding.',
        'No MLM (multi-level marketing), business opportunities, or commission-only schemes unless explicitly declared and approved.',
        'Accurate descriptions: Postings must clearly state the job description, required qualifications, compensation ranges, and location details.',
        'Resumes farming: Do not post generic or mock job listings solely for the purpose of collecting candidate databases or farming contact details.'
      ]
    },
    {
      id: 'section-discrimination',
      title: '4. Equal Opportunity & Fair Hiring',
      content: `PlovDev is committed to providing a discrimination-free hiring environment. Recruiters must adhere to all applicable national and international labor laws.`,
      bullets: [
        'Equal Opportunity: Job descriptions and screening practices must not discriminate based on race, gender, religion, age, disability, sexual orientation, or national origin.',
        'Recruiters must comply with all equal opportunity employment rules and fair hiring regulations.',
        'Job listings that contain offensive language, biased requirements, or discriminatory screening questions will be removed immediately.'
      ]
    },
    {
      id: 'section-data-privacy',
      title: '5. Candidate Data Privacy & Security',
      content: `Candidate applications, profiles, and resumes contain sensitive personal data. Recruiters act as independent data controllers and must ensure strict confidentiality.`,
      bullets: [
        'Data usage: Candidate information must be used strictly for evaluation purposes for the specific job posting listed.',
        'No selling: You may not sell, trade, or distribute candidate resumes or contact info to any third-party marketing databases.',
        'Security: Ensure that candidate resumes and profiles are stored securely and accessed only by authorized team members.',
        'GDPR/CCPA: Comply with all applicable data privacy laws, and respect requests from candidates to delete their profile details or applications.'
      ]
    }
  ], []);

  const filteredSections = useMemo(() => {
    if (!searchTerm.trim()) return sections;
    const lowerSearch = searchTerm.toLowerCase();
    return sections.filter(sec => 
      sec.title.toLowerCase().includes(lowerSearch) ||
      sec.content.toLowerCase().includes(lowerSearch) ||
      sec.bullets.some(b => b.toLowerCase().includes(lowerSearch))
    );
  }, [searchTerm, sections]);

  const handlePrint = () => {
    window.print();
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="w-full pb-16 font-sans print:pt-4 print:pb-4">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg mb-6 print:hidden">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta text-left">Recruiter Terms &amp; Conditions</h1>
          <p className="text-xs text-slate-500 font-semibold mt-1 text-left">Last updated: June 6, 2026</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 py-2 px-4 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 shadow-sm transition-all duration-200 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print or Save PDF</span>
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="mb-6 print:hidden flex w-full items-center gap-2.5 rounded-full border border-white/55 dark:border-slate-800/80 bg-white/65 dark:bg-slate-900/45 px-4 py-2.5 shadow-[0_10px_30px_rgba(15,23,42,0.08)] dark:shadow-none backdrop-blur-md transition-all duration-300 focus-within:border-amber-300/90 dark:focus-within:border-amber-400/80 focus-within:bg-white/80 dark:focus-within:bg-slate-900/75 focus-within:shadow-[0_12px_32px_rgba(245,158,11,0.14)]">
        <Search className="h-4 w-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
        <input 
          type="text"
          placeholder="Search terms or keyword..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-200 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-505 font-semibold pr-2 border-none ring-0 focus:ring-0 focus:border-none focus:outline-none"
        />
      </div>

      {/* Grid Layout for ToC and Policies */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Table of Contents sidebar */}
        <div className="lg:col-span-4 bg-white border border-slate-100 rounded-2xl p-6 shadow-md sticky top-28 print:hidden hidden lg:block">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-4 text-left">Table of Contents</h3>
          <ul className="space-y-1">
            {sections.map((sec) => (
              <li key={sec.id}>
                <button
                  onClick={() => scrollToSection(sec.id)}
                  className="group w-full text-left py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-2 bg-transparent border-none cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 group-hover:bg-slate-900 dark:group-hover:bg-white transition-colors" />
                  <span className="truncate text-slate-500 dark:text-slate-400 group-hover:!text-slate-900 dark:group-hover:!text-white transition-colors">
                    {sec.title.substring(3)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 pt-5 border-t border-slate-100 flex gap-3 text-amber-800 rounded-2xl p-4 border border-amber-100/40 text-left">
            <HelpCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-amber-900">Need Help?</h4>
              <p className="text-[10px] text-amber-700/90 mt-0.5 leading-relaxed font-semibold">
                For questions regarding these recruiter policies, email our compliance team at <span className="font-bold underline">legal@plovdev.com</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Policies container - Unified Paper Container */}
        <div className="lg:col-span-8 bg-white border border-slate-100 rounded-2xl p-8 sm:p-10 shadow-md print:shadow-none print:border-none print:p-0 text-left">
          <div className="space-y-8 print:space-y-10">
            {filteredSections.map((sec) => (
              <div 
                key={sec.id} 
                id={sec.id}
                className="pt-8 first:pt-0 border-t border-slate-100 first:border-none print:pt-6"
              >
                <h2 className="text-lg font-bold text-slate-800 mb-3 print:text-xl print:text-black">
                  {sec.title}
                </h2>
                
                <p className="text-sm text-slate-600 leading-relaxed font-normal mb-4 print:text-slate-850">
                  {sec.content}
                </p>

                <ul className="space-y-2.5">
                  {sec.bullets.map((bullet, bulletIdx) => (
                    <li key={bulletIdx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 flex-shrink-0 print:bg-black" />
                      <span className="text-sm text-slate-700 font-medium leading-relaxed print:text-slate-800">
                        {bullet}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {filteredSections.length === 0 && (
              <div className="p-8 text-center text-slate-400">
                <p className="font-bold text-sm">No matching policies found</p>
                <p className="text-[11px] text-slate-400 mt-1">Try searching with a different term or keyword.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Danger Zone: Stop Recruiting */}
      <div className="mt-10 print:hidden text-left">
        <div className="rounded-2xl border border-red-100 bg-red-50/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <ShieldOff className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-700">Stop Recruiting</h3>
              <p className="text-xs text-red-500/90 mt-1 leading-relaxed max-w-md">
                Deactivate your recruiter account. Your dashboard access will be locked and all active job postings will be paused. You can re-activate by accepting the terms again.
              </p>
            </div>
          </div>
          <button
            onClick={handleStopRecruiter}
            className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-600 dark:hover:bg-red-600 hover:text-white dark:hover:text-white hover:border-red-600 dark:hover:border-red-600 font-bold text-xs shadow-sm transition-all duration-200 cursor-pointer"
          >
            <ShieldOff className="w-4 h-4" />
            Deactivate
          </button>
        </div>
      </div>

      {showStopModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-black border border-slate-100 dark:border-neutral-900 rounded-3xl shadow-2xl w-full max-w-[500px] overflow-hidden flex flex-col max-h-[95vh] animate-entrance text-slate-800 dark:text-white text-left">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-neutral-900 flex items-center justify-between bg-slate-50/50 dark:bg-neutral-950/40">
              <div className="flex items-center gap-2">
                <ShieldOff className="w-5 h-5 text-yellow-500" />
                <h3 className="text-base font-extrabold tracking-tight font-jakarta text-slate-900 dark:text-yellow-400">Stop Recruiting Survey</h3>
              </div>
              <button
                onClick={() => { if (!surveySubmitting) setShowStopModal(false); }}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 dark:hover:bg-neutral-900 transition-colors flex items-center justify-center text-slate-400 hover:text-slate-600 dark:text-neutral-500 dark:hover:text-neutral-300 cursor-pointer border-none bg-transparent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            {surveySuccess ? (
              <div className="p-8 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-yellow-500/10 text-emerald-505 dark:text-yellow-450 border border-emerald-100 dark:border-yellow-500/30">
                  <CheckCircle className="w-8 h-8 text-emerald-500 dark:text-yellow-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Survey Submitted</h3>
                <p className="text-xs text-slate-500 dark:text-yellow-450/80 max-w-sm mx-auto leading-relaxed">
                  Thank you for your feedback. Your request to deactivate recruiter mode is being processed. You will be redirected to the home page shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={confirmStopRecruiter} className="p-6 overflow-y-auto flex-1 space-y-5">
                <div className="bg-red-50/50 dark:bg-yellow-500/5 border border-red-100 dark:border-yellow-500/25 p-4 rounded-2xl">
                  <p className="text-xs font-semibold text-slate-700 dark:text-yellow-400/90 leading-relaxed">
                    You are deactivating recruiter mode. Your active job postings will be paused and access locked. Help us improve PlovDev by answering a quick survey before deactivating.
                  </p>
                </div>

                {surveyError && (
                  <div className="p-4 bg-red-50 dark:bg-yellow-500/5 border border-red-100 dark:border-yellow-500/25 text-red-650 dark:text-yellow-450 rounded-xl text-xs font-semibold">
                    {surveyError}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    1. Why are you deactivating? *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { value: 'Finished hiring for all open positions', label: 'Finished hiring' },
                      { value: 'Hired elsewhere / no longer hiring', label: 'Hired elsewhere' },
                      { value: 'Not satisfied with candidate quality on PlovDev', label: 'Not satisfied with quality' },
                      { value: 'Platform is too expensive or hard to use', label: 'Platform difficulty/cost' },
                      { value: 'Other', label: 'Other reason' }
                    ].map((opt) => {
                      const active = surveyReason === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSurveyReason(opt.value)}
                          className={`text-left py-2.5 px-4 border rounded-xl text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                            active
                              ? 'bg-amber-50 dark:bg-yellow-500/10 border-amber-300 dark:border-yellow-500 text-amber-900 dark:text-yellow-400 shadow-sm'
                              : 'bg-white dark:bg-black border-slate-200 dark:border-neutral-900 text-slate-605 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <CheckCircle className="w-4 h-4 text-amber-500 dark:text-yellow-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    2. How satisfied were you with applicants?
                  </label>
                  <div className="flex gap-2 items-center bg-slate-50/50 dark:bg-neutral-955/40 border border-slate-100 dark:border-neutral-900 p-3.5 rounded-2xl w-fit">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setSatisfactionRating(star)}
                        className="focus:outline-none cursor-pointer bg-transparent border-none p-0 transition-transform active:scale-95 flex items-center justify-center"
                      >
                        <Star className={`w-7 h-7 transition-colors duration-150 ${
                          star <= satisfactionRating ? 'text-yellow-400 fill-current' : 'text-slate-400 dark:text-neutral-700 hover:text-yellow-400'
                        }`} />
                      </button>
                    ))}
                    {satisfactionRating > 0 && (
                      <span className="text-xs font-bold text-slate-500 dark:text-yellow-400/80 ml-2">
                        {['Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][satisfactionRating - 1]}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    3. What was missing in applicants?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {['Technical skills', 'Years of experience', 'Soft skills/Communication', 'Nothing / Satisfied', 'Other'].map((opt) => {
                      const checked = missingQualifications.includes(opt);
                      return (
                        <label key={opt} className={`flex items-center gap-2.5 px-3.5 py-2.5 border rounded-xl cursor-pointer text-xs font-semibold transition-all ${
                          checked
                            ? 'bg-amber-50/50 dark:bg-yellow-500/10 border-amber-300 dark:border-yellow-500 text-amber-900 dark:text-yellow-400'
                            : 'bg-slate-50/50 dark:bg-black border-slate-200 dark:border-neutral-900 text-slate-605 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900'
                        }`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleCheckboxChange(opt)}
                            className="sr-only"
                          />
                          <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center shrink-0 transition-colors ${
                            checked ? 'bg-amber-500 dark:bg-yellow-500 border-amber-500 dark:border-yellow-500 text-white dark:text-black' : 'border-slate-300 dark:border-neutral-800 bg-white dark:bg-black'
                          }`}>
                            {checked && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    4. Additional notes (optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tell us more about how we can improve PlovDev for recruiters..."
                    value={surveyNotes}
                    onChange={(e) => setSurveyNotes(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-neutral-950/40 border border-slate-200 dark:border-neutral-900 rounded-xl py-2.5 px-4 text-xs text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-neutral-700 outline-none focus:border-amber-300 dark:focus:border-yellow-500/50 focus:ring-2 focus:ring-amber-200/50 dark:focus:ring-yellow-500/20 transition-all font-semibold font-jakarta"
                  />
                </div>

                <div className="pt-4 flex gap-3 justify-end border-t border-slate-100 dark:border-neutral-900">
                  <button
                    type="button"
                    disabled={surveySubmitting}
                    onClick={() => setShowStopModal(false)}
                    className="py-2.5 px-4 bg-white dark:bg-black hover:bg-slate-100 dark:hover:bg-neutral-900 text-slate-600 dark:text-slate-300 font-bold text-xs rounded-xl border border-slate-200 dark:border-neutral-900 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={surveySubmitting}
                    onClick={handleSkipClick}
                    className={`py-2.5 px-4 font-bold text-xs rounded-xl border transition-all cursor-pointer disabled:opacity-50 shadow-sm ${
                      surveyReason === 'Skipped survey'
                        ? 'bg-amber-50 dark:bg-yellow-500/10 border-amber-300 dark:border-yellow-500 text-amber-900 dark:text-yellow-400 font-extrabold'
                        : 'bg-slate-100 dark:bg-black border-transparent dark:border-neutral-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-neutral-900'
                    }`}
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    disabled={surveySubmitting || !surveyReason}
                    className={`py-2.5 px-5 font-bold text-xs rounded-xl shadow-md transition-all border-none flex items-center justify-center gap-2 min-w-[150px] ${
                      surveyReason && !surveySubmitting
                        ? 'bg-red-500 hover:bg-red-650 dark:bg-yellow-400 dark:hover:bg-yellow-500 text-white dark:text-black shadow-red-200 dark:shadow-none cursor-pointer'
                        : 'bg-slate-100 dark:bg-neutral-900 text-slate-400 dark:text-neutral-700 cursor-not-allowed'
                    }`}
                  >
                    {surveySubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white dark:border-black border-t-transparent rounded-full animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit & Confirm</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default RecruitorTerms;
