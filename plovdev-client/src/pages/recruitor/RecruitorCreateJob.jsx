import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Briefcase, 
  X, 
  CheckCircle, 
  HelpCircle,
  Building,
  DollarSign,
  Users,
  Compass,
  Award,
  Mail,
  Clock,
  Eye,
  MapPin,
  ChevronDown
} from 'lucide-react';
import { createJobService, updateJobService } from '../../services/Job.service';
import { IoTimeOutline } from 'react-icons/io5';
import axiosClient from '../../api/axiosClient';

const RecruitorCreateJob = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const jobToEdit = location.state?.jobToEdit;
  const isEditMode = !!jobToEdit;

  const [isPendingLimitReached, setIsPendingLimitReached] = useState(false);
  const [pendingJobsCount, setPendingJobsCount] = useState(0);

  useEffect(() => {
    if (!isEditMode) {
      axiosClient.get('/jobs/me')
        .then(res => {
          if (res.data && res.data.data) {
            const pending = res.data.data.filter(j => j.status === 'pending review');
            setPendingJobsCount(pending.length);
            if (pending.length >= 10) {
              setIsPendingLimitReached(true);
            }
          }
        })
        .catch(err => {
          console.error("Failed to check pending job limits:", err);
        });
    }
  }, [isEditMode]);


  // Form State
  const [formData, setFormData] = useState({
    title: '',
    company_name: '',
    emp_type: 'Full-Time',
    location: '',
    experience: '',
    salary_min: '',
    salary_max: '',
    open_positions: 1,
    description: '',
    contact_email: '',
    status: 'pending review', // Enforce ENUM: pending review, published, rejected
    apply: '',
    expires_at: '',
    company_logo: ''
  });

  // Skills tags state
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState(['React']); // Default sample tags matching screenshot

  // Survey post-submit state (Option C)
  const [showSurvey, setShowSurvey] = useState(false);
  const [surveyReason, setSurveyReason] = useState('');
  const [otherReasonText, setOtherReasonText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showDraftLimitModal, setShowDraftLimitModal] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Pre-populate if editing
  useEffect(() => {
    if (jobToEdit) {
      setFormData({
        title: jobToEdit.title || '',
        company_name: jobToEdit.company_name || '',
        emp_type: jobToEdit.emp_type || 'Full-Time',
        location: jobToEdit.location || '',
        experience: jobToEdit.experience || '',
        salary_min: jobToEdit.salary_min || '',
        salary_max: jobToEdit.salary_max || '',
        open_positions: jobToEdit.open_positions || 1,
        description: jobToEdit.description || '',
        contact_email: jobToEdit.contact_email || '',
        status: jobToEdit.status || 'pending review',
        apply: jobToEdit.apply || '',
        expires_at: jobToEdit.expires_at ? new Date(jobToEdit.expires_at).toISOString().split('T')[0] : '',
        company_logo: jobToEdit.company_logo || ''
      });
      setSkills(Array.isArray(jobToEdit.skills) ? jobToEdit.skills : []);
    }
  }, [jobToEdit]);

  // Form Validation logic
  const validateForm = (isDraft = false) => {
    const errors = {};

    if (isDraft) {
      if (formData.salary_min !== '') {
        const val = parseFloat(formData.salary_min);
        if (val < 0 || formData.salary_min.toString().includes('-')) {
          errors.salary_min = 'Salary cannot be negative';
        } else if (val > 100000) {
          errors.salary_min = 'Salary cannot exceed $100,000';
        }
      }
      if (formData.salary_max !== '') {
        const val = parseFloat(formData.salary_max);
        if (val < 0 || formData.salary_max.toString().includes('-')) {
          errors.salary_max = 'Salary cannot be negative';
        } else if (val > 100000) {
          errors.salary_max = 'Salary cannot exceed $100,000';
        }
      }
      if (formData.salary_min !== '' && formData.salary_max !== '' && parseFloat(formData.salary_min) > parseFloat(formData.salary_max)) {
        errors.salary_max = 'Maximum salary cannot be less than minimum salary';
      }
      if (formData.open_positions !== '') {
        const positions = parseInt(formData.open_positions);
        if (positions < 1) {
          errors.open_positions = 'Open positions must be at least 1';
        } else if (positions > 1000) {
          errors.open_positions = 'Open positions must be between 1 and 1000';
        }
      }
      setFieldErrors(errors);
      return Object.keys(errors).length === 0;
    }

    if (!formData.title.trim()) {
      errors.title = 'Job title is required';
    } else if (formData.title.trim().length < 5 || formData.title.trim().length > 100) {
      errors.title = 'Job title must be between 5 and 100 characters';
    }

    if (!formData.company_name.trim()) {
      errors.company_name = 'Company name is required';
    } else if (formData.company_name.trim().length < 2 || formData.company_name.trim().length > 100) {
      errors.company_name = 'Company name must be between 2 and 100 characters';
    }

    if (!formData.location.trim()) {
      errors.location = 'Location is required';
    } else if (formData.location.trim().length < 5 || formData.location.trim().length > 150) {
      errors.location = 'Location must be between 5 and 150 characters';
    }

    if (!formData.experience.trim()) {
      errors.experience = 'Experience level is required';
    } else if (formData.experience.trim().length > 50) {
      errors.experience = 'Experience level must not exceed 50 characters';
    }

    if (formData.salary_min === '') {
      errors.salary_min = 'Minimum salary is required';
    } else {
      const val = parseFloat(formData.salary_min);
      if (val < 0 || formData.salary_min.toString().includes('-')) {
        errors.salary_min = 'Minimum salary must be a positive number';
      } else if (val > 100000) {
        errors.salary_min = 'Minimum salary cannot exceed $100,000';
      }
    }

    if (formData.salary_max === '') {
      errors.salary_max = 'Maximum salary is required';
    } else {
      const val = parseFloat(formData.salary_max);
      if (val < 0 || formData.salary_max.toString().includes('-')) {
        errors.salary_max = 'Maximum salary must be a positive number';
      } else if (val > 100000) {
        errors.salary_max = 'Maximum salary cannot exceed $100,000';
      }
    }

    if (formData.salary_min !== '' && formData.salary_max !== '' && parseFloat(formData.salary_min) > parseFloat(formData.salary_max)) {
      errors.salary_max = 'Maximum salary cannot be less than minimum salary';
    }

    if (formData.open_positions === '') {
      errors.open_positions = 'Open positions count is required';
    } else {
      const positions = parseInt(formData.open_positions);
      if (positions < 1 || positions > 1000) {
        errors.open_positions = 'Open positions must be between 1 and 1000';
      }
    }

    if (skills.length === 0) {
      errors.skills = 'At least 1 required skill is required';
    } else if (skills.length > 20) {
      errors.skills = 'You cannot have more than 20 skill tags';
    } else if (skills.some(s => s.length > 50)) {
      errors.skills = 'Each skill tag must not exceed 50 characters';
    }

    if (!formData.description.trim()) {
      errors.description = 'Job description is required';
    } else if (formData.description.trim().length < 50 || formData.description.trim().length > 5000) {
      errors.description = 'Job description must be between 50 and 5000 characters';
    }

    if (!formData.contact_email.trim()) {
      errors.contact_email = 'HR contact email is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.contact_email.trim())) {
        errors.contact_email = 'Please enter a valid email address';
      }
    }

    if (formData.apply.trim()) {
      try {
        const urlStr = formData.apply.trim();
        if (!urlStr.startsWith('http://') && !urlStr.startsWith('https://')) {
          errors.apply = 'Apply link must start with http:// or https://';
        } else {
          new URL(urlStr);
        }
      } catch (e) {
        errors.apply = 'Please enter a valid URL';
      }
    }

    if (!formData.expires_at.trim()) {
      errors.expires_at = 'Application deadline is required';
    } else {
      const deadline = new Date(formData.expires_at);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (deadline <= today) {
        errors.expires_at = 'Application deadline must be a future date';
      }
    }

    if (!formData.company_logo || !formData.company_logo.trim()) {
      errors.company_logo = 'Company logo is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Skill tags handlers
  const handleSkillKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = skillInput.trim();
      if (skills.length >= 20) {
        setFieldErrors(prev => ({
          ...prev,
          skills: 'You can add a maximum of 20 skill tags.'
        }));
        return;
      }
      if (val.length > 50) {
        setFieldErrors(prev => ({
          ...prev,
          skills: 'Each skill tag must not exceed 50 characters.'
        }));
        return;
      }
      if (val && !skills.includes(val)) {
        const updatedSkills = [...skills, val];
        setSkills(updatedSkills);
        setSkillInput('');
        setFieldErrors(prev => {
          const copy = { ...prev };
          delete copy.skills;
          return copy;
        });
      }
    }
  };

  const handleRemoveSkill = (tagToRemove) => {
    const updatedSkills = skills.filter(s => s !== tagToRemove);
    setSkills(updatedSkills);
    if (updatedSkills.length > 0 && updatedSkills.length <= 20) {
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy.skills;
        return copy;
      });
    }
  };

  const handleClear = () => {
    setFormData({
      title: '',
      company_name: '',
      emp_type: 'Full-Time',
      location: '',
      experience: '',
      salary_min: '',
      salary_max: '',
      open_positions: 1,
      description: '',
      contact_email: '',
      status: 'pending review',
      apply: '',
      expires_at: '',
      company_logo: ''
    });
    setSkills([]);
    setSkillInput('');
    setErrorMsg('');
    setFieldErrors({});
    setShowClearConfirm(false);
  };

  const handleNumberKeyDown = (e) => {
    if (e.key === '-' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear field-specific error as user types
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1 * 1024 * 1024) {
        setFieldErrors(prev => ({
          ...prev,
          company_logo: 'Company logo size must not exceed 1MB'
        }));
        return;
      }
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy.company_logo;
        return copy;
      });

      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          company_logo: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveJob = async (statusToSet) => {
    const isDraft = statusToSet === 'draft';
    if (!validateForm(isDraft)) {
      setErrorMsg('Please correct the validation errors below before submitting.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const payload = {
      ...formData,
      status: statusToSet,
      skills,
      salary_min: formData.salary_min ? parseFloat(formData.salary_min) : null,
      salary_max: formData.salary_max ? parseFloat(formData.salary_max) : null,
      open_positions: formData.open_positions ? parseInt(formData.open_positions) : null
    };

    try {
      let result;
      if (isEditMode) {
        result = await updateJobService(jobToEdit.id, payload);
      } else {
        result = await createJobService(payload);

        try {
          // Prepend to recruiter jobs locally so the dashboard is synchronized immediately
          const storedJobs = localStorage.getItem('recruiter_jobs');
          const jobsArray = storedJobs ? JSON.parse(storedJobs) : [];
          
          const newJobSimulated = {
            id: result?.data?.id || Date.now(),
            title: payload.title,
            company_name: payload.company_name,
            department: 'Engineering', // Default fallback
            type: payload.emp_type,
            status: payload.status === 'published' ? 'Active' : (payload.status === 'draft' ? 'Draft' : 'Pending'),
            applicants: 0,
            date: new Date().toISOString().split('T')[0],
            ...payload,
            // Replace potential huge base64 logo with server URL if available, or empty string to save space
            company_logo: result?.data?.company_logo || (payload.company_logo?.startsWith('data:') ? '' : payload.company_logo)
          };

          localStorage.setItem('recruiter_jobs', JSON.stringify([newJobSimulated, ...jobsArray]));
        } catch (storageError) {
          console.warn('Failed to sync new job to localStorage:', storageError);
        }
      }

      if (statusToSet === 'draft') {
        // Direct navigation for draft
        navigate('/recruiter', { state: { toastMessage: 'Job draft saved successfully!' } });
      } else {
        // Open post-success feedback survey
        setShowSurvey(true);
      }
    } catch (err) {
      if (err.message && err.message.toLowerCase().includes('maximum limit of') && err.message.toLowerCase().includes('job drafts')) {
        setShowDraftLimitModal(true);
      } else {
        setErrorMsg(err.message || 'Failed to save job opening.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSaveJob('pending review');
  };

  const handleSurveySubmit = () => {
    const finalReason = surveyReason === 'Other' ? otherReasonText : surveyReason;
    if (finalReason) {
      localStorage.setItem('recruiter_survey_reason', finalReason);
    }
    navigate('/recruiter');
  };

  const isFormComplete = 
    formData.title.trim() !== '' &&
    formData.company_name.trim() !== '' &&
    formData.emp_type.trim() !== '' &&
    formData.location.trim() !== '' &&
    formData.experience.trim() !== '' &&
    formData.salary_min !== '' &&
    formData.salary_max !== '' &&
    formData.open_positions !== '' &&
    formData.description.trim() !== '' &&
    formData.contact_email.trim() !== '' &&
    formData.apply.trim() !== '' &&
    formData.expires_at.trim() !== '' &&
    skills.length > 0;

  if (isPendingLimitReached && !isEditMode) {
    return (
      <div className="flex flex-col gap-6 pb-12 w-full max-w-full font-inter items-center justify-center p-6 min-h-[50vh]">
        <div className="max-w-xl w-full bg-white dark:bg-slate-900 border border-amber-205 dark:border-amber-955/60 rounded-3xl p-8 shadow-lg text-center flex flex-col items-center gap-6">
          <div className="w-16 h-16 bg-amber-50 dark:bg-amber-955/20 rounded-full flex items-center justify-center border border-amber-100 dark:border-amber-900/50">
            <X className="w-8 h-8 text-amber-500" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight font-jakarta mb-2">
              Pending Jobs Limit Reached
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-inter leading-relaxed">
              You currently have <strong className="text-amber-550">{pendingJobsCount} job listings</strong> pending administrator review. 
              To prevent duplicate postings and spam, recruiters are limited to 10 pending job listings at a time.
            </p>
          </div>
          <div className="flex gap-4 w-full">
            <button
              onClick={() => navigate("/recruiter")}
              className="flex-1 py-3.5 px-6 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer border-none font-jakarta"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-inter">

      {/* Draft Limit Reached Modal */}
      {showDraftLimitModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-entrance" style={{backdropFilter: 'blur(6px)', backgroundColor: 'rgba(15,23,42,0.4)'}}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 mx-4 w-full max-w-sm text-center border border-slate-100 dark:border-slate-800">
            <div className="w-12 h-12 bg-amber-50 dark:bg-amber-955/20 rounded-full flex items-center justify-center border border-amber-100 dark:border-amber-900/50 mx-auto mb-5 animate-pulse">
              <Briefcase className="w-6 h-6 text-amber-500" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white font-jakarta mb-2">Draft Limit Reached</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm font-medium font-inter leading-relaxed mb-6">
              You have reached the maximum limit of 20 job drafts. Please delete or publish existing drafts before saving a new one.
            </p>
            <button
              type="button"
              onClick={() => setShowDraftLimitModal(false)}
              className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-100 dark:shadow-none transition-all cursor-pointer border-none font-jakarta"
            >
              Understand
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Clear Form Confirmation Modal */}
      {showClearConfirm && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-entrance" style={{backdropFilter: 'blur(6px)', backgroundColor: 'rgba(15,23,42,0.4)'}}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 mx-4 w-full max-w-sm text-center border border-slate-100 dark:border-slate-800">
            <div className="w-12 h-12 bg-red-50 dark:bg-red-955/30 rounded-full flex items-center justify-center border border-red-100 dark:border-red-900/50 mx-auto mb-5 animate-pulse">
              <X className="w-6 h-6 text-red-500 dark:text-red-400" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white font-jakarta mb-2">Clear All Fields?</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm font-medium font-inter leading-relaxed mb-6">
              All the information you've entered in this form will be permanently removed. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-3 px-4 bg-white hover:bg-slate-50 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 border border-slate-200 dark:border-slate-700 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer font-jakarta"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="flex-1 py-3 px-4 bg-red-500 hover:bg-red-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-red-100 dark:shadow-none transition-all cursor-pointer border-none font-jakarta"
              >
                Yes, Clear Form
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Header Banner (Matches Admin Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">
            {isEditMode ? 'Edit Job Opening' : 'Create Job Opening'}
          </h1>
          <p className="text-sm text-slate-655 dark:text-slate-400 font-medium font-inter mt-1">
            {isEditMode ? 'Modify the job criteria to update the job listing.' : 'Fill out the job criteria to publish to the job board portal.'}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Create Job Form Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-sm w-full">
            {!showSurvey ? (
              <>
                {errorMsg && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-2xl">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Core Info Section */}
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-850 dark:text-slate-200 mb-5 flex items-center gap-2 font-jakarta uppercase tracking-wider">
                      <Building className="w-4 h-4 text-amber-500" />
                      <span>Core Information</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Job Title *</label>
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                            {formData.title.length}/100
                          </span>
                        </div>
                        <input 
                          type="text" 
                          name="title"
                          required
                          maxLength={100}
                          placeholder="e.g. Senior Full-stack Developer"
                          value={formData.title}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.title 
                              ? 'border-red-400 focus:border-red-500' 
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.title && (
                          <p className="text-red-500 dark:text-red-450 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.title}
                          </p>
                        )}
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Company Name *</label>
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                            {formData.company_name.length}/100
                          </span>
                        </div>
                        <input 
                          type="text" 
                          name="company_name"
                          required
                          maxLength={100}
                          placeholder="e.g. ABA Bank"
                          value={formData.company_name}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.company_name 
                              ? 'border-red-400 focus:border-red-500' 
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.company_name && (
                          <p className="text-red-500 dark:text-red-450 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.company_name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Company Logo *</label>
                        <div className="flex items-center gap-4 bg-slate-50/30 dark:bg-slate-955/10 border border-slate-150 dark:border-slate-800/80 rounded-2xl p-3">
                          <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                            {formData.company_logo ? (
                              <img src={formData.company_logo} alt="Company Logo" className="w-full h-full object-cover" />
                            ) : (
                              <Building className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                            )}
                          </div>
                          <div className="flex-1">
                            <input 
                              type="file" 
                              accept="image/*"
                              onChange={handleLogoChange}
                              className="hidden"
                              id="logo-upload"
                            />
                            <div className="flex gap-2">
                              <label 
                                htmlFor="logo-upload"
                                className="py-2 px-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold text-[11px] uppercase tracking-wider rounded-xl cursor-pointer transition-colors inline-block font-jakarta border border-slate-200 dark:border-slate-700"
                              >
                                Upload Logo
                              </label>
                              {formData.company_logo && (
                                <button
                                  type="button"
                                  onClick={() => setFormData(prev => ({ ...prev, company_logo: '' }))}
                                  className="py-2 px-3 bg-red-50 hover:bg-red-100 dark:bg-red-955/20 text-red-600 dark:text-red-400 font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-1 font-inter font-medium">Square logo recommended (max 1MB)</p>
                            {fieldErrors.company_logo && (
                              <p className="text-red-500 dark:text-red-450 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                                {fieldErrors.company_logo}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Logistics Section */}
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-855 dark:text-slate-200 mb-5 flex items-center gap-2 font-jakarta uppercase tracking-wider">
                      <Compass className="w-4 h-4 text-amber-500" />
                      <span>Logistics &amp; Compensation</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div className="relative" ref={dropdownRef}>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Employment Type *</label>
                        <button
                          type="button"
                          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                          className="w-full flex items-center justify-between bg-white dark:bg-slate-950 border border-slate-205 dark:border-slate-805 rounded-2xl py-3 px-3.5 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-300/20 transition-all cursor-pointer"
                        >
                          <span>{formData.emp_type}</span>
                          <ChevronDown className={`w-4 h-4 text-slate-400 dark:text-slate-550 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-amber-500' : ''}`} />
                        </button>
                        
                        {isDropdownOpen && (
                          <div className="absolute left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-entrance py-1">
                            {['Full-Time', 'Part-Time', 'Contract', 'Remote', 'Internship'].map((type) => (
                              <button
                                key={type}
                                type="button"
                                onClick={() => {
                                  setFormData(prev => ({ ...prev, emp_type: type }));
                                  setIsDropdownOpen(false);
                                  if (fieldErrors.emp_type) {
                                    setFieldErrors(prev => {
                                      const copy = { ...prev };
                                      delete copy.emp_type;
                                      return copy;
                                    });
                                  }
                                }}
                                className={`w-full text-left px-4 py-2.5 text-sm font-semibold font-inter transition-colors flex items-center justify-between ${
                                  formData.emp_type === type
                                    ? 'bg-amber-50 dark:bg-amber-955/20 text-amber-600 dark:text-amber-450'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <span>{type}</span>
                                {formData.emp_type === type && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Location *</label>
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-550">
                            {formData.location.length}/50
                          </span>
                        </div>
                        <input 
                          type="text" 
                          name="location"
                          maxLength={50}
                          placeholder="e.g. Khan Chamkar Mon, Phnom Penh, Cambodia"
                          value={formData.location}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.location
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        <p className="text-xs text-slate-400 mt-1 font-inter font-medium">Format: Khan/District, City/Province, Country</p>
                        {fieldErrors.location && (
                          <p className="text-red-500 dark:text-red-450 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.location}
                          </p>
                        )}
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Experience Level *</label>
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                            {formData.experience.length}/50
                          </span>
                        </div>
                        <input 
                          type="text" 
                          name="experience"
                          maxLength={50}
                          placeholder="e.g. 3-5 Years"
                          value={formData.experience}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.experience
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.experience && (
                          <p className="text-red-500 dark:text-red-450 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.experience}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-5">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Min Salary ($) *</label>
                        <input 
                          type="number" 
                          name="salary_min"
                          placeholder="1500"
                          max="100000"
                          onKeyDown={handleNumberKeyDown}
                          value={formData.salary_min}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.salary_min
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.salary_min && (
                          <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.salary_min}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Max Salary ($) *</label>
                        <input 
                          type="number" 
                          name="salary_max"
                          placeholder="3000"
                          max="100000"
                          onKeyDown={handleNumberKeyDown}
                          value={formData.salary_max}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.salary_max
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.salary_max && (
                          <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.salary_max}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Open Positions *</label>
                        <input 
                          type="number" 
                          name="open_positions"
                          min="1"
                          max="1000"
                          onKeyDown={handleNumberKeyDown}
                          placeholder="1"
                          value={formData.open_positions}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.open_positions
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.open_positions && (
                          <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.open_positions}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Skills Section */}
                  <div>
                    <div className="flex justify-between items-center mb-5">
                      <h3 className="text-sm font-extrabold text-slate-855 dark:text-slate-200 flex items-center gap-2 font-jakarta uppercase tracking-wider mb-0">
                        <Award className="w-4 h-4 text-amber-500" />
                        <span>Required Skills *</span>
                      </h3>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 font-inter">
                        {skills.length}/20 tags
                      </span>
                    </div>
                    <div className={`border rounded-2xl p-5 space-y-4 bg-white dark:bg-slate-950/40 ${
                      fieldErrors.skills 
                        ? 'border-red-400' 
                        : 'border-slate-200 dark:border-slate-800'
                    }`}>
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill, idx) => (
                          <span key={idx} className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 text-xs font-bold py-1.5 px-3 rounded-full font-jakarta shadow-sm">
                            <span>{skill}</span>
                            <button 
                              type="button" 
                              onClick={() => handleRemoveSkill(skill)}
                              className="bg-transparent border-none text-slate-400 hover:text-slate-600 dark:text-slate-505 dark:hover:text-slate-300 cursor-pointer p-0 flex items-center transition-colors"
                            >
                              <X className="w-3 h-3 stroke-[2.5]" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <input 
                        type="text" 
                        placeholder={skills.length >= 20 ? "Limit reached (maximum 20 skills)" : "Type a skill and press Enter..."}
                        disabled={skills.length >= 20}
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={handleSkillKeyDown}
                        className="w-full bg-transparent border-none text-sm text-slate-900 dark:text-slate-100 font-semibold placeholder-slate-400 dark:placeholder:!text-slate-400 outline-none pt-3 border-t border-slate-100 dark:border-slate-805 font-inter disabled:cursor-not-allowed"
                      />
                    </div>
                    {fieldErrors.skills && (
                      <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                        {fieldErrors.skills}
                      </p>
                    )}
                  </div>

                  {/* Details & Contact Section */}
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-855 dark:text-slate-200 mb-5 flex items-center gap-2 font-jakarta uppercase tracking-wider">
                      <Mail className="w-4 h-4 text-amber-500" />
                      <span>Job Details &amp; Contact</span>
                    </h3>
                    <div className="space-y-5">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Job Description *</label>
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 font-inter">
                            {formData.description.length}/5000
                          </span>
                        </div>
                        <textarea 
                          rows={5}
                          name="description"
                          maxLength={5000}
                          placeholder="Provide details regarding day-to-day work requirements..."
                          value={formData.description}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3.5 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all resize-y ${
                            fieldErrors.description
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.description && (
                          <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.description}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">HR Contact Email *</label>
                        <input 
                          type="email" 
                          name="contact_email"
                          placeholder="recruitment@company.com"
                          value={formData.contact_email}
                          onChange={handleInputChange}
                          className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                            fieldErrors.contact_email
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                          }`}
                        />
                        {fieldErrors.contact_email && (
                          <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                            {fieldErrors.contact_email}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">
                            Apply URL / External Link
                            <span className="text-[11px] text-slate-400 dark:text-slate-550 font-semibold ml-2">(Optional)</span>
                          </label>
                          <input 
                            type="text" 
                            name="apply"
                            placeholder="https://careers.yourcompany.com/job-id"
                            value={formData.apply}
                            onChange={handleInputChange}
                            className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-300/20 transition-all ${
                              fieldErrors.apply
                                ? 'border-red-400 focus:border-red-500'
                                : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                            }`}
                          />
                          {fieldErrors.apply && (
                            <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                              {fieldErrors.apply}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">
                            Application Deadline * 
                            <span className="text-[11px] text-amber-600 dark:text-amber-500 font-bold ml-2">
                              (Job will automatically expire once this date is reached)
                            </span>
                          </label>
                          <input 
                            type="date" 
                            name="expires_at"
                            value={formData.expires_at}
                            onChange={handleInputChange}
                            className={`w-full bg-white dark:bg-slate-955/40 dark:focus:bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter outline-none focus:ring-2 focus:ring-amber-300/20 transition-all cursor-pointer ${
                              fieldErrors.expires_at
                                ? 'border-red-400 focus:border-red-500'
                                : 'border-slate-200 dark:border-slate-805 focus:border-amber-400'
                            }`}
                          />
                          {fieldErrors.expires_at && (
                            <p className="text-red-500 dark:text-red-455 text-[11px] font-bold mt-1.5 font-jakarta tracking-wide">
                              {fieldErrors.expires_at}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-4">
                    {Object.keys(fieldErrors).length > 0 && (
                      <div className="flex flex-col gap-1 text-red-655 dark:text-red-400 text-sm font-semibold font-inter bg-red-50/40 dark:bg-red-955/15 border border-red-200/50 dark:border-red-900/40 p-3.5 rounded-2xl animate-entrance">
                        <div className="flex items-center gap-2">
                          <X className="w-4 h-4 text-red-500 shrink-0" />
                          <span>Please correct the errors in the form before submitting:</span>
                        </div>
                        <ul className="list-disc pl-6 mt-1 text-xs space-y-0.5 font-medium">
                          {Object.values(fieldErrors).map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-4 justify-end">
                    <button 
                      type="button"
                      onClick={() => setShowPreviewModal(true)}
                      className="py-3.5 px-6 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs uppercase tracking-wider rounded-2xl transition-colors cursor-pointer font-jakarta flex items-center justify-center gap-1.5 border-none"
                    >
                      <Eye className="w-4.5 h-4.5" />
                      <span>Preview Post</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowClearConfirm(true)}
                      className="py-3.5 px-6 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-650 hover:text-slate-905 dark:text-slate-355 dark:hover:text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer font-jakarta"
                    >
                      Clear Form
                    </button>
                    <button 
                      type="button"
                      disabled={loading}
                      onClick={() => handleSaveJob('draft')}
                      className={`py-3.5 px-6 font-extrabold text-xs uppercase tracking-wider rounded-2xl border border-slate-200 dark:border-slate-750 transition-all flex items-center justify-center gap-1.5 font-jakarta ${
                        !loading
                          ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-805 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 cursor-pointer' 
                          : 'bg-slate-50 dark:bg-slate-850 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
                      }`}
                    >
                      <span>Save Draft</span>
                    </button>
                    <button 
                      type="submit"
                      disabled={loading}
                      className={`py-3.5 px-6 font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all border-none flex items-center justify-center gap-1.5 font-jakarta ${
                        !loading
                          ? 'bg-amber-500 hover:bg-amber-600 text-slate-955 hover:shadow-md cursor-pointer' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
                      }`}
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-slate-955 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                      <span>{isEditMode ? 'Save Changes' : 'Submit for Review'}</span>
                    </button>
                  </div>
                </div>
              </form>
              </>
            ) : (
              // Success Survey overlay
              <div className="py-6 flex flex-col items-center max-w-md mx-auto text-center animate-entrance">
                <div className="w-14 h-14 bg-amber-50 dark:bg-amber-955/30 rounded-full flex items-center justify-center border border-amber-100 dark:border-amber-900/50 mb-6 shadow-md shadow-amber-100 dark:shadow-none animate-bounce">
                  <Clock className="w-7 h-7 text-amber-500" />
                </div>
                
                <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white font-jakarta">
                  {isEditMode ? 'Job Listing Updated' : 'Job Submitted for Review'}
                </h2>
                <p className="text-slate-650 dark:text-slate-400 text-sm mt-3 leading-relaxed font-semibold font-inter">
                  {isEditMode 
                    ? 'Your changes have been saved and the job is now awaiting administrator review.' 
                    : 'Your job opening has been received and is now awaiting administrator approval before it goes live on the job board.'}
                </p>

                {/* Pending status badge */}
                <div className="mt-5 flex items-center gap-2 bg-amber-50 dark:bg-amber-955/30 border border-amber-200 dark:border-amber-800 text-amber-805 dark:text-amber-300 text-xs font-extrabold py-2 px-5 rounded-full font-jakarta uppercase tracking-wider shadow-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <span>Status: Pending Admin Review</span>
                </div>

                <div className="my-8 w-full border-t border-b border-slate-100 dark:border-slate-800 py-6">
                  <p className="text-slate-900 dark:text-white font-extrabold text-base mb-3 font-jakarta">
                    Help Us Improve Your Experience
                  </p>
                  <p className="text-slate-650 dark:text-slate-400 text-sm mb-5 font-semibold font-inter">
                    What is the main reason you chose to post your job openings on PlovDev?
                  </p>

                  <div className="space-y-3 text-left">
                    {[
                      "To find specialized developer/tech talent",
                      "To reach local candidates in the region",
                      "Recommended by a colleague or friend",
                      "Testing alternative local job boards",
                      "Other"
                    ].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSurveyReason(option)}
                        className={`w-full text-left py-3.5 px-5 border rounded-2xl text-sm font-bold transition-all flex items-center justify-between cursor-pointer font-jakarta ${
                          surveyReason === option 
                            ? 'bg-amber-50 dark:bg-amber-955/30 border-amber-400 text-amber-955 dark:text-amber-300 shadow-md shadow-amber-500/5' 
                            : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 border-slate-200 dark:border-slate-850 text-slate-700 dark:text-slate-350 hover:border-slate-300'
                        }`}
                      >
                        <span>{option}</span>
                        {surveyReason === option && <CheckCircle className="w-5 h-5 text-amber-500" />}
                      </button>
                    ))}

                    {surveyReason === 'Other' && (
                      <input 
                        type="text" 
                        placeholder="Please specify your reason..."
                        value={otherReasonText}
                        onChange={(e) => setOtherReasonText(e.target.value)}
                        className="w-full bg-white dark:bg-slate-955/50 border border-slate-200 dark:border-slate-800 rounded-2xl py-3 px-4 text-sm font-semibold text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-200/20 transition-all mt-3 font-inter animate-entrance"
                      />
                    )}
                  </div>
                </div>

                <div className="w-full flex gap-3 justify-end pt-2">
                  <button 
                    type="button"
                    onClick={() => navigate('/recruiter')}
                    className="py-3 px-6 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-650 hover:text-slate-900 dark:text-slate-350 dark:hover:text-white font-extrabold text-xs uppercase tracking-wider rounded-xl border border-slate-200 dark:border-slate-750 transition-all cursor-pointer font-jakarta"
                  >
                    Skip
                  </button>
                  <button 
                    type="button"
                    disabled={!surveyReason || (surveyReason === 'Other' && !otherReasonText)}
                    onClick={handleSurveySubmit}
                    className={`py-3 px-6 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all border-none font-jakarta ${
                      surveyReason && (surveyReason !== 'Other' || otherReasonText)
                        ? 'bg-amber-500 hover:bg-amber-600 text-slate-955 shadow-md cursor-pointer' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    Submit Feedback
                  </button>
                </div>
              </div>
            )}
      </div>

      {/* Preview Modal */}
      {showPreviewModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-entrance" style={{backdropFilter: 'blur(8px)', backgroundColor: 'rgba(15,23,42,0.45)'}}>
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-805 w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-8 py-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-jakarta">Role Overview</h3>
              <button 
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-750 dark:hover:text-slate-200 transition-colors border-none flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-8 overflow-y-auto overflow-x-hidden space-y-6">
              {/* Job Card Header Preview */}
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                  {formData.company_logo ? (
                    <img src={formData.company_logo} alt="Company Logo" className="w-full h-full object-cover" />
                  ) : (
                    <Building className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <div>
                  <h4 className="text-2xl font-black text-slate-900 dark:text-white font-jakarta tracking-tight leading-tight break-all break-words">
                    {formData.title || ''}
                  </h4>
                  <div className="flex items-center gap-2 mt-2 font-jakarta">
                    {formData.company_name && (
                      <span className="text-sm font-bold text-slate-550 dark:text-slate-400 break-words">{formData.company_name}</span>
                    )}
                    {formData.company_name && formData.emp_type && (
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                    )}
                    {formData.emp_type && (
                      <span className="bg-amber-50 dark:bg-amber-955/35 border border-amber-205 dark:border-amber-900/60 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest">
                        {formData.emp_type}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Grid Details */}
              {(formData.experience || formData.location || formData.salary_min || formData.salary_max || formData.open_positions) && (
                <div className="bg-slate-50/50 dark:bg-slate-955/20 border border-slate-100 dark:border-slate-805 rounded-3xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Experience */}
                  {formData.experience && (
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Experience Level</p>
                        <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5 break-words">{formData.experience}</p>
                      </div>
                    </div>
                  )}
                  {/* Location */}
                  {formData.location && (
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Location</p>
                        <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5 break-words">{formData.location}</p>
                      </div>
                    </div>
                  )}
                  {/* Salary */}
                  {(formData.salary_min || formData.salary_max) && (
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Monthly Salary</p>
                        <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                          {`$${Number(formData.salary_min || 0).toLocaleString()} - $${Number(formData.salary_max || 0).toLocaleString()}`}
                        </p>
                      </div>
                    </div>
                  )}
                  {/* Vacancy */}
                  {formData.open_positions && (
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Open Positions</p>
                        <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                          {`${formData.open_positions} ${formData.open_positions > 1 ? 'vacancies' : 'vacancy'}`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Skills required list */}
              {skills.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta mb-3 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Required Skills</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {skills.map((skill, idx) => (
                      <span key={idx} className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-805 text-slate-700 dark:text-slate-350 text-xs font-bold py-2 px-4 rounded-xl font-jakarta transition-colors shadow-sm break-all">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Description */}
              {formData.description && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta mb-3 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Job Description</span>
                  </p>
                  <div className="p-6 bg-slate-50/50 dark:bg-slate-950/20 border-l-4 border-l-amber-500 border border-y-slate-200/60 border-r-slate-200/60 dark:border-y-slate-805 dark:border-r-slate-805 rounded-r-2xl rounded-l-md shadow-sm">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed font-inter whitespace-pre-wrap break-all">
                      {formData.description}
                    </p>
                  </div>
                </div>
              )}

              {/* Apply/Contact details */}
              {formData.contact_email && (
                <div className="bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <Mail className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                    <span>Questions about the role? Email HR directly:</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-455 font-inter break-all">
                    {formData.contact_email}
                  </span>
                </div>
              )}

              {/* Expire / Deadline */}
              {formData.expires_at && (() => {
                const exp = new Date(formData.expires_at);
                const isExpired = exp < new Date();
                return (
                  <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                    isExpired
                      ? 'bg-red-50/60 border-red-100 dark:bg-red-950/20 dark:border-red-900/40'
                      : 'bg-amber-50/60 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/40'
                  }`}>
                    <IoTimeOutline className={`text-lg shrink-0 ${isExpired ? 'text-red-400' : 'text-amber-500'}`} />
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-widest font-jakarta text-slate-400">
                        {isExpired ? 'Expired On' : 'Application Deadline'}
                      </p>
                      <p className={`text-sm font-extrabold font-jakarta mt-0.5 ${isExpired ? 'text-red-500' : 'text-amber-600'}`}>
                        {exp.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    {isExpired && (
                      <span className="ml-auto text-[10px] font-extrabold font-jakarta px-2.5 py-1 rounded-full bg-red-100 text-red-500 uppercase tracking-wide">
                        Expired
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
            {/* Modal Footer */}
            <div className="px-8 py-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex justify-end gap-3 shrink-0">
              <button 
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="py-2.5 px-6 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-bold text-sm rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default RecruitorCreateJob;
