import React, { useEffect, useState, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import HeroSectionCard from '../../components/layout/HeroSectionCard'
import JobBoardimage from '../../assets/JobHeroimage.png'
import JobCard from '../../components/jobs/JobCard'
import { getAllJobs, getFavoriteJobsService, applyToJobService, getAppliedJobIdsService } from '../../services/Job.service'
import { useAuth } from '../../hooks/useAuth'
import { X, Search, RefreshCw, ChevronDown, Check, Eye, Upload, ExternalLink } from 'lucide-react'
import { IoLocationOutline, IoBagSharp, IoBriefcaseOutline, IoTimeOutline } from 'react-icons/io5'
import { FaDollarSign } from 'react-icons/fa6'
import { RxPeople } from 'react-icons/rx'
import { PiCertificate } from 'react-icons/pi'
import { CiMail } from 'react-icons/ci'

const CAMBODIAN_CITIES = [
  "Phnom Penh",
  "Siem Reap",
  "Battambang",
  "Sihanoukville",
  "Kampot",
  "Kep",
  "Takeo",
  "Kampong Cham",
  "Kampong Chhnang",
  "Kampong Speu",
  "Kampong Thom",
  "Kandal",
  "Koh Kong",
  "Kratie",
  "Mondulkiri",
  "Oddar Meanchey",
  "Pailin",
  "Preah Vihear",
  "Prey Veng",
  "Pursat",
  "Ratanakiri",
  "Stung Treng",
  "Svay Rieng",
  "Banteay Meanchey",
  "Tboung Khmum"
];

const extractCity = (locationStr) => {
  if (!locationStr) return "Unknown";
  const matched = CAMBODIAN_CITIES.find(city => 
    locationStr.toLowerCase().includes(city.toLowerCase())
  );
  if (matched) return matched;
  
  const firstPart = locationStr.split(',')[0].trim();
  return firstPart || locationStr;
};

const STANDARD_TYPES = [
  "Full-Time",
  "Part-Time",
  "Contract",
  "Remote",
  "Internship"
];

const JobBoardPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [favoriteJobIds, setFavoriteJobIds] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  // Apply Modal State
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyFormData, setApplyFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    cv: null,
    cvFileName: "",
    cvFileSize: 0
  });
  const [cvPreviewUrl, setCvPreviewUrl] = useState(null);
  const [showCvPreview, setShowCvPreview] = useState(false);
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyFieldErrors, setApplyFieldErrors] = useState({});

  // Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState("");
  const [isSalaryDropdownOpen, setIsSalaryDropdownOpen] = useState(false);

  // Temporary filter states for confirm button validation
  const [tempLocations, setTempLocations] = useState([]);
  const [tempTypes, setTempTypes] = useState([]);
  const [tempSalary, setTempSalary] = useState("");

  const locationDropdownRef = React.useRef(null);
  const typeDropdownRef = React.useRef(null);
  const salaryDropdownRef = React.useRef(null);

  // Infinite scroll states
  const [visibleCount, setVisibleCount] = useState(6);
  const observerRef = useRef(null);

  useEffect(() => {
    setVisibleCount(6);
  }, [searchTerm, selectedLocations, selectedTypes, selectedSalary]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target)) {
        setIsLocationDropdownOpen(false);
      }
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(event.target)) {
        setIsTypeDropdownOpen(false);
      }
      if (salaryDropdownRef.current && !salaryDropdownRef.current.contains(event.target)) {
        setIsSalaryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleToggleLocationTemp = (cityName) => {
    setTempLocations(prev => {
      if (prev.includes(cityName)) {
        return prev.filter(c => c !== cityName);
      } else {
        return [...prev, cityName];
      }
    });
  };

  const handleToggleTypeTemp = (typeName) => {
    setTempTypes(prev => {
      if (prev.includes(typeName)) {
        return prev.filter(t => t !== typeName);
      } else {
        return [...prev, typeName];
      }
    });
  };

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      const data = await getAllJobs();
      setJobs(data || []);
      setLoading(false);
    };
    fetchJobs();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setFavoriteJobIds([]);
      setAppliedJobIds([]);
      return;
    }
    getFavoriteJobsService()
      .then((data) => {
        const ids = (data || []).map((item) => item.job?.id ?? item.id).filter(Boolean);
        setFavoriteJobIds(ids);
      })
      .catch((err) => console.error("Error loading favorite jobs:", err));

    getAppliedJobIdsService()
      .then((ids) => setAppliedJobIds(ids || []))
      .catch((err) => console.error("Error loading applied jobs:", err));
  }, [isAuthenticated]);

  const normalizeLocationString = (str) => {
    if (!str) return "";
    return str
      .toLowerCase()
      .replace(/[\s,.-]+/g, "")         // remove spaces, punctuation, commas
      .replace(/chomkar/g, "chamkar")    // map chomkar to chamkar spelling variation
      .replace(/khan/g, "");             // strip "khan" prefix to match "Chamkar Mon" with "Khan Chamkar Mon"
  };



  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedLocations([]);
    setSelectedTypes([]);
    setSelectedSalary("");
    setTempLocations([]);
    setTempTypes([]);
    setTempSalary("");
  };

  // Apply Modal Helpers
  const openApplyModal = () => {
    if (cvPreviewUrl) {
      URL.revokeObjectURL(cvPreviewUrl);
      setCvPreviewUrl(null);
    }
    setApplyFormData({
      fullName: user?.fullName || "",
      email: user?.email || "",
      phone: user?.phoneNumber || "",
      cv: null,
      cvFileName: "",
      cvFileSize: 0
    });
    setShowApplyModal(true);
    setApplyError("");
    setApplySuccess(false);
    setApplyFieldErrors({});
  };

  const validateApplyForm = () => {
    const errors = {};
    const { fullName, email, phone, cv } = applyFormData;

    if (!fullName || !fullName.trim()) {
      errors.fullName = 'Full name is required.';
    } else if (fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    } else if (fullName.trim().length > 100) {
      errors.fullName = 'Full name cannot exceed 100 characters.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    const phoneRegex = /^[0-9+\-\s]+$/;
    if (!phone || !phone.trim()) {
      errors.phone = 'Phone number is required.';
    } else if (phone.trim().length < 5) {
      errors.phone = 'Phone number must be at least 5 characters.';
    } else if (phone.trim().length > 20) {
      errors.phone = 'Phone number cannot exceed 20 characters.';
    } else if (!phoneRegex.test(phone.trim())) {
      errors.phone = 'Phone number can only contain digits, +, -, and spaces.';
    }

    if (!cv) {
      errors.cv = 'Please upload a PDF copy of your CV.';
    }

    return errors;
  };

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      alert("Please log in to apply for this job listing.");
      return;
    }
    openApplyModal();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setApplyError("Only PDF files are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setApplyError("File size exceeds the 5MB limit.");
      return;
    }

    setApplyError("");

    // Create a preview URL for the iframe
    if (cvPreviewUrl) URL.revokeObjectURL(cvPreviewUrl);
    const previewUrl = URL.createObjectURL(file);
    setCvPreviewUrl(previewUrl);

    const reader = new FileReader();
    reader.onload = () => {
      setApplyFormData(prev => ({
        ...prev,
        cv: reader.result,
        cvFileName: file.name,
        cvFileSize: file.size
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCv = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (cvPreviewUrl) {
      URL.revokeObjectURL(cvPreviewUrl);
      setCvPreviewUrl(null);
    }
    setApplyFormData(prev => ({ ...prev, cv: null, cvFileName: "", cvFileSize: 0 }));
    setApplyError("");
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    const errors = validateApplyForm();
    if (Object.keys(errors).length > 0) {
      setApplyFieldErrors(errors);
      return;
    }
    setApplyFieldErrors({});

    setApplySubmitting(true);
    setApplyError("");

    try {
      await applyToJobService(selectedJob.id, {
        fullName: applyFormData.fullName,
        email: applyFormData.email,
        phone: applyFormData.phone,
        cv: applyFormData.cv
      });
      setAppliedJobIds(prev => [...prev, selectedJob.id]);
      setApplySuccess(true);
    } catch (err) {
      console.error("Apply error:", err);
      setApplyError(err.message || "Failed to submit application. Please try again.");
    } finally {
      setApplySubmitting(false);
    }
  };

  // Get dynamic cities with job count
  const availableCities = React.useMemo(() => {
    const cityMap = {};
    jobs.forEach(job => {
      const city = extractCity(job.location);
      if (city && city !== "Unknown") {
        cityMap[city] = (cityMap[city] || 0) + 1;
      }
    });
    return Object.entries(cityMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [jobs]);

  // Get dynamic employment types with job count
  const availableTypes = React.useMemo(() => {
    const typeMap = {};
    // Initialize standard types with 0 count
    STANDARD_TYPES.forEach(t => {
      typeMap[t] = 0;
    });

    jobs.forEach(job => {
      const t = job.emp_type;
      if (t) {
        const stdMatch = STANDARD_TYPES.find(std => std.toLowerCase() === t.toLowerCase());
        if (stdMatch) {
          typeMap[stdMatch] = (typeMap[stdMatch] || 0) + 1;
        } else {
          typeMap[t] = (typeMap[t] || 0) + 1;
        }
      }
    });

    return Object.entries(typeMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [jobs]);

  const matchesSalaryRange = (job, selectedRange) => {
    if (!selectedRange) return true;
    
    let min = job.salary_min ? parseFloat(job.salary_min) : null;
    let max = job.salary_max ? parseFloat(job.salary_max) : null;
    
    if (min === null && max === null) {
      return false;
    }

    if (min === null) min = max;
    if (max === null) max = min;

    if (selectedRange === "500-") {
      return min < 500;
    }
    if (selectedRange === "500+") {
      return min >= 500 && min < 1000;
    }
    if (selectedRange === "1000+") {
      return min >= 1000 && min < 1500;
    }
    if (selectedRange === "1500+") {
      return min >= 1500 && min < 2000;
    }
    if (selectedRange === "2000+") {
      return min >= 2000;
    }
    
    return true;
  };

  const getSalaryRangeCount = (range) => {
    return jobs.filter(job => matchesSalaryRange(job, range)).length;
  };

  // Filtering Logic
  const filteredJobs = jobs.filter(job => {
    const matchesSearch =
      !searchTerm ||
      job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesLocation =
      selectedLocations.length === 0 ||
      selectedLocations.some(selLoc => {
        const normJobLoc = normalizeLocationString(job.location);
        const normSelLoc = normalizeLocationString(selLoc);
        return normJobLoc.includes(normSelLoc) || normSelLoc.includes(normJobLoc);
      });

    const matchesType =
      selectedTypes.length === 0 ||
      selectedTypes.some(selType => job.emp_type?.toLowerCase() === selType.toLowerCase());

    const matchesSalary = matchesSalaryRange(job, selectedSalary);

    return matchesSearch && matchesLocation && matchesType && matchesSalary;
  });

  const jobsToRender = filteredJobs.slice(0, visibleCount);

  // Callback ref to attach observer when element mounts
  const lastElementRef = useCallback((node) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    if (node) {
      const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && visibleCount < filteredJobs.length) {
          setVisibleCount((prev) => prev + 6);
        }
      }, { rootMargin: "150px" });
      observer.observe(node);
      observerRef.current = observer;
    }
  }, [visibleCount, filteredJobs.length]);

  return (
    <div className="min-h-screen pb-16 font-sans">
      <div className="mt-28">
        <HeroSectionCard
          Title1="Job in"
          Title2="Cambodia."
          Subtitle="Find Your Next Big Opportunity with thousands of jobs that actually match your skills and your goals"
          body="PlovDev works hand-in-hand with a growing network of tech companies and IT partners to bring you exclusive job opportunities you won't find anywhere else. From startups to established tech firms — they come to us because they want talent like you."
          img={JobBoardimage}
          marque1="ABA"
          marque2="Amret"
          marque3="Wing Bank"
          marque4="EMCAST"
          marque5="ACELEDA Bank"
          marque6="PPCBank"
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-8 mt-12">
        {/* Modern Filter Panel */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 md:p-6 shadow-sm mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            {/* Search Field */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search jobs or company name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/10 focus:border-amber-500 transition-all text-slate-800"
              />
            </div>

            {/* Select Dropdowns and Controls */}
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:flex-wrap">
              {/* Location Select (Custom Multi-select checkbox dropdown) */}
              <div className="relative flex-1 sm:flex-none shrink-0" ref={locationDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    if (!isLocationDropdownOpen) {
                      setTempLocations(selectedLocations);
                    }
                    setIsLocationDropdownOpen(!isLocationDropdownOpen);
                  }}
                  className="w-full sm:w-56 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-medium text-slate-700 flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">
                    {selectedLocations.length === 0
                      ? "All Locations"
                      : selectedLocations.length === 1
                      ? selectedLocations[0]
                      : `${selectedLocations.length} locations`}
                  </span>
                  <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isLocationDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isLocationDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-64 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="max-h-60 overflow-y-auto custom-scrollbar py-1">
                      {/* All Locations Option */}
                      <button
                        type="button"
                        onClick={() => setTempLocations([])}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors"
                      >
                        <span>All Locations</span>
                        {tempLocations.length === 0 && <Check size={14} className="text-amber-500" />}
                      </button>

                      {/* Dynamic Cities */}
                      {availableCities.map((city) => {
                        const isChecked = tempLocations.includes(city.name);
                        return (
                          <label
                            key={city.name}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleLocationTemp(city.name)}
                                className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                              />
                              <span>{city.name}</span>
                            </div>
                            <span className="text-xs text-slate-400">({city.count})</span>
                          </label>
                        );
                      })}
                    </div>
                    {/* Done Button */}
                    <div className="border-t border-slate-100 p-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLocations(tempLocations);
                          setIsLocationDropdownOpen(false);
                        }}
                        className="px-4 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Type Select (Custom Multi-select checkbox dropdown) */}
              <div className="relative flex-1 sm:flex-none shrink-0" ref={typeDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    if (!isTypeDropdownOpen) {
                      setTempTypes(selectedTypes);
                    }
                    setIsTypeDropdownOpen(!isTypeDropdownOpen);
                  }}
                  className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-medium text-slate-700 flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">
                    {selectedTypes.length === 0
                      ? "All Types"
                      : selectedTypes.length === 1
                      ? selectedTypes[0]
                      : `${selectedTypes.length} types`}
                  </span>
                  <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isTypeDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isTypeDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="max-h-60 overflow-y-auto custom-scrollbar py-1">
                      {/* All Types Option */}
                      <button
                        type="button"
                        onClick={() => setTempTypes([])}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors"
                      >
                        <span>All Types</span>
                        {tempTypes.length === 0 && <Check size={14} className="text-amber-500" />}
                      </button>

                      {/* Dynamic Types */}
                      {availableTypes.map((type) => {
                        const isChecked = tempTypes.includes(type.name);
                        return (
                          <label
                            key={type.name}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleTypeTemp(type.name)}
                                className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                              />
                              <span>{type.name}</span>
                            </div>
                            <span className="text-xs text-slate-400">({type.count})</span>
                          </label>
                        );
                      })}
                    </div>
                    {/* Done Button */}
                    <div className="border-t border-slate-100 p-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTypes(tempTypes);
                          setIsTypeDropdownOpen(false);
                        }}
                        className="px-4 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Salary Select (Custom Single-select dropdown with check indicators) */}
              <div className="relative flex-1 sm:flex-none shrink-0" ref={salaryDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    if (!isSalaryDropdownOpen) {
                      setTempSalary(selectedSalary);
                    }
                    setIsSalaryDropdownOpen(!isSalaryDropdownOpen);
                  }}
                  className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-medium text-slate-700 flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">
                    {selectedSalary === ""
                      ? "All Salaries"
                      : selectedSalary === "500-"
                      ? "Under 500"
                      : selectedSalary}
                  </span>
                  <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isSalaryDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isSalaryDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="max-h-60 overflow-y-auto custom-scrollbar py-1">
                      {/* All Salaries Option */}
                      <label
                        className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="salaryRange"
                            checked={tempSalary === ""}
                            onChange={() => setTempSalary("")}
                            className="w-4 h-4 border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                          />
                          <span className={tempSalary === "" ? "text-slate-900" : ""}>All Salaries</span>
                        </div>
                      </label>

                      {/* Salary Ranges */}
                      {[
                        { value: "500-", label: "Under 500" },
                        { value: "500+", label: "500+" },
                        { value: "1000+", label: "1000+" },
                        { value: "1500+", label: "1500+" },
                        { value: "2000+", label: "2000+" }
                      ].map((range) => {
                        const isChecked = tempSalary === range.value;
                        const count = getSalaryRangeCount(range.value);
                        return (
                          <label
                            key={range.value}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name="salaryRange"
                                checked={isChecked}
                                onChange={() => setTempSalary(range.value)}
                                className="w-4 h-4 border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                              />
                              <span className={isChecked ? "text-slate-900" : ""}>{range.label}</span>
                            </div>
                            <span className="text-xs text-slate-400">({count})</span>
                          </label>
                        );
                      })}
                    </div>
                    {/* Done Button */}
                    <div className="border-t border-slate-100 p-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSalary(tempSalary);
                          setIsSalaryDropdownOpen(false);
                        }}
                        className="px-4 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Reset Button */}
              <button
                onClick={handleResetFilters}
                className="flex items-center justify-center gap-2 px-5 py-3 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-2xl text-sm font-semibold transition-all duration-200 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Jobs Container */}
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-gray-300 rounded-xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 w-full">
                <div className="flex gap-5 items-start md:items-center w-full md:w-auto">
                  {/* Company Logo box */}
                  <div className="w-16 h-16 bg-slate-200 rounded-xl shrink-0" />
                  
                  {/* Content lines */}
                  <div className="text-left space-y-2 w-full">
                    <div className="flex items-center gap-2">
                      <div className="h-5 bg-slate-200 rounded-md w-48" />
                      <div className="h-4 bg-slate-200 rounded-full w-16" />
                    </div>
                    <div className="h-4 bg-slate-200 rounded-md w-32" />
                    <div className="flex gap-1.5 pt-1">
                      <div className="h-4 bg-slate-200 rounded-md w-12" />
                      <div className="h-4 bg-slate-200 rounded-md w-12" />
                      <div className="h-4 bg-slate-200 rounded-md w-12" />
                    </div>
                  </div>
                </div>

                {/* Right side pricing / location */}
                <div className="flex flex-row md:flex-col justify-between md:justify-center items-center md:items-end gap-3 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
                  <div className="text-left md:text-right space-y-1.5">
                    <div className="h-5 bg-slate-200 rounded-md w-28" />
                    <div className="h-3 bg-slate-200 rounded-md w-20" />
                  </div>
                  <div className="h-4 bg-slate-200 rounded-md w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredJobs.length > 0 ? (
          <>
            <div className="space-y-4">
              {jobsToRender.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onClick={() => setSelectedJob(job)}
                  initialIsFavorite={favoriteJobIds.includes(job.id)}
                  isApplied={appliedJobIds.includes(job.id)}
                />
              ))}
            </div>

            {visibleCount < filteredJobs.length && (
              <div ref={lastElementRef} className="w-full min-h-[10px]" />
            )}
          </>
        ) : (
          <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center shadow-xs">
            <IoBriefcaseOutline className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-800">No vacancies matching your criteria</h3>
            <p className="text-slate-500 text-sm mt-1 mb-6 max-w-md mx-auto">
              We couldn't find any job posts matching your active filters. Try broadening your keywords or resetting parameters.
            </p>
            <button
              onClick={handleResetFilters}
              className="px-6 py-2.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition duration-200"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* REDESIGNED JOB DETAILS MODAL */}
      {selectedJob && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => setSelectedJob(null)}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-pointer"
          style={{backdropFilter: 'blur(8px)', backgroundColor: 'rgba(15,23,42,0.45)'}}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200 flex flex-col text-slate-800 text-left max-h-[90vh] cursor-default"
          >

            {/* Modal Header */}
            <div className="flex justify-between items-center px-8 py-5 border-b border-slate-100 shrink-0">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Role Overview</span>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar">

              {/* Header Info */}
              <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <div className="w-20 h-20 bg-slate-50 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 shadow-xs border border-slate-100">
                  <img
                    src={selectedJob.company_logo || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60"}
                    alt={selectedJob.company_name}
                    className="object-cover w-full h-full"
                    onError={(e) => {
                      e.target.src = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60";
                    }}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <h2 className="text-2xl font-extrabold text-slate-900 leading-snug tracking-tight break-words break-all">{selectedJob.title}</h2>
                  <p className="text-sm text-slate-500 font-medium flex items-center gap-2 flex-wrap">
                    <span className="break-words break-all">{selectedJob.company_name}</span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="px-3 py-1 bg-orange-50 text-orange-500 border border-orange-200 rounded-full text-[10px] font-semibold uppercase tracking-wider">
                      {selectedJob.emp_type}
                    </span>
                  </p>
                </div>
              </div>

              {/* Job Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-5 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <IoBagSharp size={15} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Experience Level</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5 break-words break-all">{selectedJob.experience || "Not specified"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <IoLocationOutline size={15} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Location</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5 break-words break-all">{selectedJob.location}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <FaDollarSign size={15} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Monthly Salary</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5">
                      {selectedJob.salary_min && selectedJob.salary_max
                        ? `$${parseInt(selectedJob.salary_min).toLocaleString()} - $${parseInt(selectedJob.salary_max).toLocaleString()}`
                        : selectedJob.salary_min
                          ? `$${parseInt(selectedJob.salary_min).toLocaleString()}`
                          : "Negotiable"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <RxPeople size={15} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Open Positions</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5">{selectedJob.open_positions || 1} vacancy</span>
                  </div>
                </div>

                {selectedJob.apply && (selectedJob.apply.trim().startsWith('http://') || selectedJob.apply.trim().startsWith('https://')) && (
                  <div className="flex items-center gap-3 col-span-1 sm:col-span-2 border-t border-slate-200/60 pt-3 mt-1">
                    <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                      <ExternalLink size={14} className="text-slate-400" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Apply URL</span>
                      <a 
                        href={selectedJob.apply.trim()} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-amber-500 hover:text-amber-600 font-semibold text-sm mt-0.5 truncate hover:underline"
                      >
                        {selectedJob.apply.trim()}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Skills */}
              {selectedJob.skills && (
                <div className="space-y-3">
                  <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <PiCertificate size={13} className="text-slate-400" /> Required Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      let list = [];
                      if (Array.isArray(selectedJob.skills)) list = selectedJob.skills;
                      else {
                        try { list = JSON.parse(selectedJob.skills); }
                        catch (e) { list = selectedJob.skills.split(',').map(s => s.trim()); }
                      }
                      return list.map((skill, idx) => (
                        <span key={idx} className="px-3.5 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-xl shadow-xs break-all break-words">
                          {skill}
                        </span>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Job Description</h3>
                <div className="p-6 bg-slate-50/50 dark:bg-slate-950/20 border-l-4 border-l-[#026357] border border-y-slate-200/60 border-r-slate-200/60 dark:border-y-slate-805 dark:border-r-slate-805 rounded-r-2xl rounded-l-md shadow-sm">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed font-inter whitespace-pre-line break-all">
                    {selectedJob.description}
                  </p>
                </div>
              </div>

              {/* Contact Email info */}
              {selectedJob.contact_email && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-600 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <CiMail size={14} className="text-slate-400 shrink-0" />
                    <span>Questions about the role? Email HR directly:</span>
                  </div>
                  <a href={`mailto:${selectedJob.contact_email}`} className="font-bold text-[#026357] hover:underline">{selectedJob.contact_email}</a>
                </div>
              )}

              {/* Expire / Deadline */}
              {selectedJob.expires_at && (() => {
                const exp = new Date(selectedJob.expires_at);
                const isExpired = exp < new Date();
                return (
                  <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                    isExpired ? 'bg-red-50/60 border-red-100' : 'bg-amber-50/60 border-amber-100'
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
            <div className="flex justify-end items-center gap-3 px-8 py-5 border-t border-slate-105 bg-slate-50/50 shrink-0">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 text-sm focus:outline-none"
              >
                Close
              </button>
              {(() => {
                const isOwner = isAuthenticated && user && Number(user.id) === Number(selectedJob.userId);
                if (isOwner) {
                  return (
                    <button
                      onClick={() => navigate('/recruiter/createjob', { state: { jobToEdit: selectedJob } })}
                      className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl transition duration-200 text-sm shadow-md whitespace-nowrap focus:outline-none"
                    >
                      Edit Job Listing
                    </button>
                  );
                }

                if (appliedJobIds.includes(selectedJob.id)) {
                  return (
                    <button
                      disabled
                      className="px-6 py-2.5 bg-emerald-500 text-white font-bold rounded-xl text-sm shadow-md whitespace-nowrap cursor-not-allowed flex items-center gap-1.5"
                    >
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                      Applied
                    </button>
                  );
                }

                return (
                  <button
                    onClick={handleApplyClick}
                    className="px-6 py-2.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl transition duration-200 text-sm shadow-md whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
                  >
                    Apply Now
                  </button>
                );
              })()}
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* CV SUBMISSION MODAL */}
      {showApplyModal && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => { if (!applySubmitting) setShowApplyModal(false); }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-pointer"
          style={{backdropFilter: 'blur(8px)', backgroundColor: 'rgba(15,23,42,0.45)'}}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[32px] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200 flex flex-col text-slate-800 text-left cursor-default"
          >
            <div className="flex justify-between items-center px-8 py-5 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-jakarta">Apply for Position</h3>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">{selectedJob.title} at {selectedJob.company_name}</p>
              </div>
              <button
                onClick={() => { if (!applySubmitting) setShowApplyModal(false); }}
                className="p-1.5 rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors duration-200 focus:outline-none"
              >
                <X size={18} />
              </button>
            </div>
            {applySuccess ? (
              <div className="p-8 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 border border-emerald-100">
                  <Check className="h-8 w-8" strokeWidth={2.5} />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">Application Submitted!</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Your details and CV have been successfully sent to the recruiter. Keep an eye on your email for updates.
                </p>
                <div className="pt-4">
                  <button
                    onClick={() => {
                      setShowApplyModal(false);
                      setSelectedJob(null);
                    }}
                    className="px-6 py-2.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition duration-200"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-8 space-y-4 overflow-y-auto max-h-[70vh]">
                {selectedJob.apply && (selectedJob.apply.trim().startsWith('http://') || selectedJob.apply.trim().startsWith('https://')) && (
                  <div className="p-4 bg-zinc-950 dark:bg-black border-l-4 border-yellow-400 rounded-r-2xl rounded-l-md text-xs font-semibold text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-md">
                    <div className="flex items-center gap-2">
                      <ExternalLink size={14} className="text-yellow-400 shrink-0" />
                      <span>Prefer to apply directly on the company site?</span>
                    </div>
                    <a 
                      href={selectedJob.apply.trim()} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-bold text-yellow-400 hover:text-yellow-300 underline flex items-center gap-1 shrink-0 transition-colors"
                    >
                      Go to Company Site &rarr;
                    </a>
                  </div>
                )}

                {applyError && (
                  <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-semibold">
                    {applyError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name *</label>
                  <input
                    type="text"
                    value={applyFormData.fullName}
                    onChange={(e) => { setApplyFormData(prev => ({ ...prev, fullName: e.target.value })); setApplyFieldErrors(prev => ({ ...prev, fullName: undefined })); }}
                    placeholder="Enter your full name"
                    className={`w-full bg-slate-50 border rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 transition-all font-semibold ${applyFieldErrors.fullName ? 'border-red-400 focus:ring-red-100 focus:border-red-400' : 'border-slate-200 focus:ring-teal-500/10 focus:border-teal-500'}`}
                  />
                  {applyFieldErrors.fullName && <p className="text-[10px] text-red-500 font-semibold mt-1">{applyFieldErrors.fullName}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address *</label>
                    <input
                      type="email"
                      value={applyFormData.email}
                      onChange={(e) => { setApplyFormData(prev => ({ ...prev, email: e.target.value })); setApplyFieldErrors(prev => ({ ...prev, email: undefined })); }}
                      placeholder="you@example.com"
                      className={`w-full bg-slate-50 border rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 transition-all font-semibold ${applyFieldErrors.email ? 'border-red-400 focus:ring-red-100 focus:border-red-400' : 'border-slate-200 focus:ring-teal-500/10 focus:border-teal-500'}`}
                    />
                    {applyFieldErrors.email && <p className="text-[10px] text-red-500 font-semibold mt-1">{applyFieldErrors.email}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number *</label>
                    <input
                      type="tel"
                      value={applyFormData.phone}
                      onChange={(e) => {
                        const cleanVal = e.target.value.replace(/[^0-9+\s-]/g, '');
                        setApplyFormData(prev => ({ ...prev, phone: cleanVal }));
                        setApplyFieldErrors(prev => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="e.g. +855 12 345 678"
                      className={`w-full bg-slate-50 border rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 transition-all font-semibold ${applyFieldErrors.phone ? 'border-red-400 focus:ring-red-100 focus:border-red-400' : 'border-slate-200 focus:ring-teal-500/10 focus:border-teal-500'}`}
                    />
                    {applyFieldErrors.phone && <p className="text-[10px] text-red-500 font-semibold mt-1">{applyFieldErrors.phone}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Upload CV (PDF format) *</label>

                  {applyFormData.cv && cvPreviewUrl ? (
                    /* ── Uploaded State: compact bar ── */
                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-teal-200 bg-teal-50/50">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg">📄</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-teal-700 truncate max-w-[180px]">{applyFormData.cvFileName}</p>
                          <p className="text-[10px] text-teal-500">{(applyFormData.cvFileSize / 1024).toFixed(0)} KB · PDF</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowCvPreview(true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[10px] font-bold transition-colors"
                        >
                          <Eye className="h-3 w-3" strokeWidth={2.5} />
                          Preview
                        </button>
                        <label className="flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold transition-colors cursor-pointer">
                          Change
                          <input type="file" accept=".pdf" onChange={handleFileChange} className="hidden" />
                        </label>
                        <button
                          type="button"
                          onClick={handleRemoveCv}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded-lg text-[10px] font-bold transition-colors border border-red-100"
                        >
                          <X className="h-3 w-3" strokeWidth={2.5} />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* ── Drop Zone ── */
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 hover:border-teal-500 transition-colors bg-slate-50/50 flex flex-col items-center justify-center cursor-pointer relative group">
                      <input
                        type="file"
                        required={!applyFormData.cv}
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <div className="text-center space-y-2">
                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 border border-slate-100 group-hover:text-teal-500 group-hover:border-teal-100 transition-colors shadow-xs">
                          <Upload className="h-5 w-5" strokeWidth={2} />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[#026357] group-hover:underline">Click to upload CV</span>
                          <span className="text-slate-500 text-[10px] block">PDF file only, max size 5MB</span>
                        </div>
                      </div>
                    </div>
                  )}
                  {applyFieldErrors.cv && !applyFormData.cv && <p className="text-[10px] text-red-500 font-semibold mt-1">{applyFieldErrors.cv}</p>}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
                  <button
                    type="button"
                    disabled={applySubmitting}
                    onClick={() => setShowApplyModal(false)}
                    className="px-5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 text-xs focus:outline-none disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applySubmitting}
                    className="px-6 py-2.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl transition duration-200 text-xs shadow-md whitespace-nowrap focus:outline-none flex items-center justify-center gap-2 min-w-[120px] disabled:opacity-50"
                  >
                    {applySubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Application</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* CV FULL PREVIEW MODAL */}
      {showCvPreview && cvPreviewUrl && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => setShowCvPreview(false)}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-pointer"
          style={{backdropFilter: 'blur(8px)', backgroundColor: 'rgba(15,23,42,0.5)'}}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[24px] shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200 cursor-default" 
            style={{ height: '90vh' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-xl">📄</span>
                <div>
                  <p className="text-sm font-bold text-slate-800 truncate max-w-[300px]">{applyFormData.cvFileName}</p>
                  <p className="text-[10px] text-slate-400">{(applyFormData.cvFileSize / 1024).toFixed(0)} KB · PDF Document</p>
                </div>
              </div>
              <button
                onClick={() => setShowCvPreview(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors focus:outline-none"
              >
                <X size={18} />
              </button>
            </div>
            {/* PDF iframe */}
            <iframe
              src={cvPreviewUrl}
              title="CV Full Preview"
              className="flex-1 w-full bg-slate-50"
              style={{ border: 'none' }}
            />
            {/* Footer */}
            <div className="flex justify-end px-6 py-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setShowCvPreview(false)}
                className="px-5 py-2 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition duration-200"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default JobBoardPage