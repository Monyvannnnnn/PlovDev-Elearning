import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Printer, 
  HelpCircle,
  ShieldOff,
  X,
  CheckCircle,
  Check,
  Star
} from 'lucide-react';
import { submitJobCloseFeedbackService } from '../../services/Job.service';
import { deactivateInstructorService } from '../../services/Profile.service';
import { useAuth } from '../../hooks/useAuth';

const InstructorTerms = () => {
  const navigate = useNavigate();
  const { accessToken, setUser, user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [showStopModal, setShowStopModal] = useState(false);
  const [surveyReason, setSurveyReason] = useState('');
  const [satisfactionRating, setSatisfactionRating] = useState(0);
  const [missingQualifications, setMissingQualifications] = useState([]);
  const [surveyNotes, setSurveyNotes] = useState('');
  const [surveySubmitting, setSurveySubmitting] = useState(false);
  const [surveyError, setSurveyError] = useState('');
  const [surveySuccess, setSurveySuccess] = useState(false);

  const handleStopTeaching = () => {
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

  const confirmStopTeaching = async (e) => {
    e.preventDefault();
    if (!surveyReason) {
      setSurveyError('Please select a reason for deactivating.');
      return;
    }

    setSurveySubmitting(true);
    setSurveyError('');

    try {
      // Submit feedback to compliance via generic feedback service
      await submitJobCloseFeedbackService({
        jobId: null,
        reason: surveyReason === 'Skipped survey' ? 'Instructor Deactivation: Skipped survey' : `Instructor Deactivation: ${surveyReason}`,
        satisfactionRating: satisfactionRating > 0 ? satisfactionRating : null,
        missingQualifications: missingQualifications,
        notes: surveyNotes
      });

      // Deactivate instructor status on the backend
      await deactivateInstructorService(accessToken);

      // Update local user state so UI/routing updates immediately
      if (user && user.userProfile) {
        setUser({
          ...user,
          userProfile: {
            ...user.userProfile,
            is_verified: false,
            accountNumber: null,
            accountName: null,
            payoutAccount: null,
            khqr_url: null,
            khqr_publicId: null
          }
        });
      }

      setSurveySuccess(true);
      setTimeout(() => {
        setShowStopModal(false);
        navigate('/');
        window.location.reload();
      }, 3000);
    } catch (err) {
      console.error('Failed to submit deactivation feedback:', err);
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

  // Instructor Policy Sections
  const sections = useMemo(() => [
    {
      id: 'instructor-introduction',
      title: '1. Introduction & Acceptance',
      content: `Welcome to PlovDev. By registering as an Instructor and utilizing our platform to publish courses, host learning materials, and interact with students, you agree to comply with and be bound by these Instructor Terms and Conditions ("Agreement"). This Agreement forms a legally binding contract between you and PlovDev. If you do not agree to these terms, you must not publish courses on PlovDev.`,
      bullets: [
        'Applies to all independent instructors, creators, and subject matter experts.',
        'Acceptance occurs upon creating an instructor account or submitting a course for review.',
        'Terms may be updated periodically; continued hosting of courses implies agreement.'
      ]
    },
    {
      id: 'instructor-ownership',
      title: '2. Content Ownership & Licensing',
      content: `PlovDev respects your intellectual property rights. You retain ownership of all original materials (videos, text, resources) that you upload.`,
      bullets: [
        'You grant PlovDev a non-exclusive, worldwide, royalty-free license to host, stream, transcode, and market your course content.',
        'You represent and warrant that you hold all necessary licenses and copyrights for the materials uploaded, and that your content does not infringe third-party IP.',
        'PlovDev reserves the right to remove courses flagged for copyright violation or lack of authorized licensing.'
      ]
    },
    {
      id: 'instructor-quality',
      title: '3. Course Quality & Guidelines',
      content: `To deliver a premium experience to our learners, PlovDev maintains strict guidelines for course quality, educational structure, and professional behavior.`,
      bullets: [
        'All lectures must meet minimum video resolution (720p or higher) and clear, audible voiceover recordings.',
        'Lecture content must focus purely on education. No spammy advertising, promotional codes, or external affiliate links inside lectures.',
        'Course outlines, titles, and descriptions must accurately represent the topics taught, without clickbait or misleading promises.'
      ]
    },
    {
      id: 'instructor-revenue',
      title: '4. Revenue Share & Payouts',
      content: `We believe in fair compensation for course creators. For every course sale processed on the platform, the instructor receives 60% of the net sale amount, while PlovDev retains a 40% commission to cover hosting, maintenance, marketing, and transaction processing services.`,
      bullets: [
        'Revenue share distribution: 60% of net sale proceeds to the instructor, and 40% platform commission to PlovDev.',
        'Revenue distribution is calculated on net sales after deduction of taxes, refunds, and standard processing fees.',
        'Payouts are processed monthly and deposited into the verified bank account (ABA Bank) provided during onboarding.',
        'Refund policy: Students are eligible for standard refunds. Earnings corresponding to refunded purchases will be deducted from your account balance.'
      ]
    },
    {
      id: 'instructor-relations',
      title: '5. Student Relations & Privacy',
      content: `Building a safe and respectful student community is paramount. Instructors must act professionally in all communications.`,
      bullets: [
        'You must respond to student course queries and Q&A questions in a polite, professional, and educational manner.',
        'You may not harvest, request, or store students\' personal contact details (e.g., email addresses, phone numbers) for marketing.',
        'Attempts to conduct off-platform business transactions with PlovDev learners to avoid platform fees will result in immediate suspension.'
      ]
    }
  ], []);

  // Filter sections based on search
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
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta text-left">Instructor Terms &amp; Conditions</h1>
          <p className="text-xs text-slate-500 font-semibold mt-1 text-left">Last updated: June 11, 2026</p>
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
                For questions regarding these instructor policies, email our compliance team at <span className="font-bold underline">compliance@plovdev.com</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Policies container */}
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

      {/* Danger Zone: Stop Teaching */}
      <div className="mt-10 print:hidden text-left">
        <div className="rounded-2xl border border-red-100 bg-red-50/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <ShieldOff className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-700">Stop Teaching</h3>
              <p className="text-xs text-red-500/90 mt-1 leading-relaxed max-w-md">
                Deactivate your instructor program access. Your dashboard will be locked and student payouts will be suspended. You can request re-activation by contacting support.
              </p>
            </div>
          </div>
          <button
            onClick={handleStopTeaching}
            className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-600 dark:hover:bg-red-600 hover:text-white dark:hover:text-white hover:border-red-600 dark:hover:border-red-600 font-bold text-xs shadow-sm transition-all duration-200 cursor-pointer"
          >
            <ShieldOff className="w-4 h-4" />
            Deactivate
          </button>
        </div>
      </div>

      {/* Stop Teaching Confirmation Modal */}
      {showStopModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-black border border-slate-100 dark:border-neutral-900 rounded-3xl shadow-2xl w-full max-w-[500px] overflow-hidden flex flex-col max-h-[95vh] animate-entrance text-slate-800 dark:text-white text-left">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-neutral-900 flex items-center justify-between bg-slate-50/50 dark:bg-neutral-950/40">
              <div className="flex items-center gap-2">
                <ShieldOff className="w-5 h-5 text-yellow-500" />
                <h3 className="text-base font-extrabold tracking-tight font-jakarta text-slate-900 dark:text-yellow-400">Stop Teaching Survey</h3>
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
                  Thank you for your feedback. Your request to deactivate instructor mode is being processed. You will be redirected to the home page shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={confirmStopTeaching} className="p-6 overflow-y-auto flex-1 space-y-5">
                <div className="bg-red-50/50 dark:bg-yellow-500/5 border border-red-100 dark:border-yellow-500/25 p-4 rounded-2xl">
                  <p className="text-xs font-semibold text-slate-700 dark:text-yellow-400/90 leading-relaxed">
                    You are deactivating instructor mode. Your payouts will be paused and courses hidden. Help us improve PlovDev by answering a quick survey before confirming.
                  </p>
                </div>

                {surveyError && (
                  <div className="p-4 bg-red-50 dark:bg-yellow-500/5 border border-red-100 dark:border-yellow-500/25 text-red-650 dark:text-yellow-450 rounded-xl text-xs font-semibold">
                    {surveyError}
                  </div>
                )}

                {/* Q1: Reason for closing */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    1. Why are you deactivating instructor mode? *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { value: 'Found other teaching platform', label: 'Other platform' },
                      { value: 'Insufficient time to update courses', label: 'No time for courses' },
                      { value: 'Earnings are lower than expected', label: 'Earnings too low' },
                      { value: 'Technical difficulties with platform', label: 'Technical issues' },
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

                {/* Q2: Satisfaction Rating */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    2. Overall satisfaction with PlovDev Platform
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

                {/* Q3: What was missing */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    3. What features or tools were missing?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {['Better course editor', 'Marketing & promo tools', 'More payout methods', 'Student messaging', 'Other'].map((opt) => {
                      const checked = missingQualifications.includes(opt);
                      return (
                        <label key={opt} className={`flex items-center gap-2.5 px-3.5 py-2.5 border rounded-xl cursor-pointer text-xs font-semibold transition-all ${
                          checked 
                            ? 'bg-amber-50/50 dark:bg-yellow-500/10 border-amber-300 dark:border-yellow-500 text-amber-900 dark:text-yellow-400' 
                            : 'bg-slate-50/50 dark:bg-black border-slate-200 dark:border-neutral-900 text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900'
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

                {/* Q4: Notes */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-yellow-400/80 uppercase tracking-wider">
                    4. Additional feedback / notes (optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tell us more about how we can improve PlovDev for instructors..."
                    value={surveyNotes}
                    onChange={(e) => setSurveyNotes(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-neutral-955/40 border border-slate-200 dark:border-neutral-900 rounded-xl py-2.5 px-4 text-xs text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-neutral-700 outline-none focus:border-amber-300 dark:focus:border-yellow-500/50 focus:ring-2 focus:ring-amber-200/50 dark:focus:ring-yellow-500/20 transition-all font-semibold font-jakarta"
                  />
                </div>

                {/* Modal Footer */}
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
                        <div className="w-3.5 h-3.5 border-2 border-white dark:border-black border-t-transparent rounded-full animate-spin"></div>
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

export default InstructorTerms;
