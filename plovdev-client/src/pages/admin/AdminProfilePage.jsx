import React, { useEffect, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  Settings, Pencil, BookOpen, GraduationCap,
  UserCheck, UserCircle, X
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { getUserProfileService, updateUserProfileService } from '../../services/Profile.service'
import { getTeacherCourses, getMyEnrolledCourses } from '../../services/Course.service'
import { useNotification } from '../../context/NotificationContext'

const AdminProfilePage = () => {
  const { user, accessToken, setUser } = useAuth();
  const { showAlert } = useNotification();
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [fullNameInput, setFullNameInput] = useState("");
  const [userNameInput, setUserNameInput] = useState("");
  const [bioInput, setBioInput] = useState("");
  const [phoneNumberInput, setPhoneNumberInput] = useState("");
  const [genderInput, setGenderInput] = useState("other");
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreviewUrl, setProfilePreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [errors, setErrors] = useState({});
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // States for courses
  const [createdCourses, setCreatedCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('teaching');

  useEffect(() => {
    const fetchProfile = async () => {
      if (!accessToken) {
        setFetching(false);
        return;
      }
      try {
        const data = await getUserProfileService(accessToken);
        if (data?.userProfile) {
          const prof = data.userProfile;
          setProfile(prof);
          setFullNameInput(prof.user?.fullName || user?.fullName || "");
          setUserNameInput(prof.user?.userName || user?.userName || "");
          setBioInput(prof.bio || "");
          setPhoneNumberInput(prof.user?.phoneNumber || user?.phoneNumber || "");
          setGenderInput(prof.user?.gender || "other");
          setProfilePreviewUrl(prof.profileUrl || "");
        }
      } catch (err) {
        console.error("Error fetching user profile:", err);
        // Fallback using auth context
        setFullNameInput(user?.fullName || "");
        setUserNameInput(user?.userName || "");
        setPhoneNumberInput(user?.phoneNumber || "");
        setGenderInput(user?.gender || "other");
        setProfilePreviewUrl(user?.userProfile?.profileUrl || "");
      } finally {
        setFetching(false);
      }
    };
    fetchProfile();
  }, [accessToken, user]);

  useEffect(() => {
    const fetchCourses = async () => {
      if (!accessToken) return;
      setCoursesLoading(true);
      try {
        const [teacherRes, enrolledRes] = await Promise.all([
          getTeacherCourses(),
          getMyEnrolledCourses()
        ]);
        setCreatedCourses(teacherRes?.courses || []);
        setEnrolledCourses(enrolledRes || []);
      } catch (err) {
        console.error("Error fetching courses for profile:", err);
      } finally {
        setCoursesLoading(false);
      }
    };
    fetchCourses();
  }, [accessToken]);

  const resetZoomOnBlur = () => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      const originalContent = viewport.content;
      viewport.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
      setTimeout(() => {
        viewport.content = originalContent;
      }, 150);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileFile(file);
      setProfilePreviewUrl(URL.createObjectURL(file));
    }
  };

  const getWordCount = (text) => {
    if (!text || !text.trim()) return 0;
    return text.trim().split(/\s+/).length;
  };

  const handleSave = async () => {
    if (!accessToken) return;

    setErrors({});
    const trimmedName = fullNameInput.trim();
    const trimmedUsername = userNameInput.trim();
    const newErrors = {};

    if (!trimmedName) {
      newErrors.fullName = "Full Name is required.";
    } else if (trimmedName.length > 50) {
      newErrors.fullName = "Full Name cannot exceed 50 characters.";
    } else if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      newErrors.fullName = "Full Name can only contain letters and spaces.";
    }

    if (!trimmedUsername) {
      newErrors.userName = "Username is required.";
    } else if (trimmedUsername.length > 50) {
      newErrors.userName = "Username cannot exceed 50 characters.";
    } else if (!/^[a-zA-Z0-9_-]+$/.test(trimmedUsername)) {
      newErrors.userName = "Username can only contain letters, numbers, underscores, and hyphens.";
    }

    if (bioInput.length > 300) {
      newErrors.bio = "Bio cannot exceed 300 characters.";
    }

    const trimmedPhone = phoneNumberInput.trim();
    if (trimmedPhone) {
      if (!/^\+?[0-9\s\-()]+$/.test(trimmedPhone)) {
        newErrors.phoneNumber = "Phone number can only contain numbers, spaces, dashes, parentheses, and +.";
      } else {
        const digitCount = trimmedPhone.replace(/\D/g, "").length;
        if (digitCount < 9 || digitCount > 15) {
          newErrors.phoneNumber = "Phone number must contain between 9 and 15 digits.";
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("fullName", trimmedName);
      formData.append("userName", trimmedUsername);
      formData.append("bio", bioInput);
      formData.append("phoneNumber", trimmedPhone);
      formData.append("gender", genderInput);
      formData.append("removeProfileImage", removeProfileImage);
      if (profileFile) {
        formData.append("file", profileFile);
      }

      const data = await updateUserProfileService(formData, accessToken);
      if (data?.userProfile) {
        const prof = data.userProfile;
        setProfile(prof);
        setFullNameInput(prof.user?.fullName || "");
        setUserNameInput(prof.user?.userName || "");
        setBioInput(prof.bio || "");
        setPhoneNumberInput(prof.user?.phoneNumber || "");
        setGenderInput(prof.user?.gender || "other");
        setProfilePreviewUrl(prof.profileUrl || "");

        // Sync context state so other navbar details update
        setUser({
          ...user,
          fullName: prof.user?.fullName,
          userProfile: prof,
        });
        setRemoveProfileImage(false);
        setIsEditing(false);
        setProfileFile(null);
        showAlert("Profile updated successfully!", "success");
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      const serverMessage = err.response?.data?.message || "";
      if (serverMessage.toLowerCase().includes("username")) {
        setErrors({ userName: serverMessage });
      } else if (serverMessage.toLowerCase().includes("name")) {
        setErrors({ fullName: serverMessage });
      } else if (serverMessage.toLowerCase().includes("bio")) {
        setErrors({ bio: serverMessage });
      } else if (serverMessage.toLowerCase().includes("phone")) {
        setErrors({ phoneNumber: serverMessage });
      } else {
        showAlert(serverMessage || err.message || "Failed to update profile", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFullNameInput(profile?.user?.fullName || user?.fullName || "");
    setUserNameInput(profile?.user?.userName || user?.userName || "");
    setBioInput(profile?.bio || "");
    setPhoneNumberInput(profile?.user?.phoneNumber || user?.phoneNumber || "");
    setGenderInput(profile?.user?.gender || "other");
    setProfilePreviewUrl(profile?.profileUrl || user?.userProfile?.profileUrl || "");
    setProfileFile(null);
    setErrors({});
    setRemoveProfileImage(false);
    setIsEditing(false);
  };

  if (fetching) {
    return (
      <div className="w-full py-20 flex items-center justify-center font-sans">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-semibold animate-pulse text-sm">Loading Profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-4xl mx-auto flex flex-col gap-6 pb-12 font-sans">

      {/* Header welcome banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100/85 p-6 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta">My Profile</h1>
          <p className="text-xs text-slate-500 font-semibold mt-1">Manage and edit your admin profile details and biography.</p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
          {isEditing ? (
            <>
              <button
                onClick={handleCancel}
                disabled={saving}
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-5 rounded-xl shadow-sm duration-200 text-xs border-none cursor-pointer transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 px-5 rounded-xl shadow-sm duration-200 text-xs border-none cursor-pointer transition-all"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 px-5 rounded-xl shadow-sm duration-200 text-xs border-none cursor-pointer transition-all"
              >
                <Pencil size={14} /> Edit Profile
              </button>
              <NavLink
                to="/admin/settings"
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-5 rounded-xl shadow-sm duration-200 text-xs border-none no-underline transition-all"
              >
                <Settings size={15} /> Settings
              </NavLink>
            </>
          )}
        </div>
      </div>

      {/* Profile Card */}
      <div className="relative bg-white border border-slate-100/85 rounded-2xl p-6 flex items-center gap-6 shadow-sm">
        {/* Avatar */}
        {isEditing ? (
          <div className="flex flex-col items-center gap-2 flex-shrink-0">
            <div className="relative group">
              <div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center relative border-2 border-dashed border-slate-200">
                {profilePreviewUrl ? (
                  <img src={profilePreviewUrl} alt={fullNameInput} className="w-full h-full object-cover" />
                ) : (
                  <UserCircle size={64} className="text-slate-400" />
                )}
                <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white text-[10px] cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <Pencil size={14} className="mb-1" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            {profilePreviewUrl && (
              <button
                type="button"
                onClick={() => {
                  setProfilePreviewUrl("");
                  setProfileFile(null);
                  setRemoveProfileImage(true);
                }}
                className="text-[10px] text-red-500 hover:text-red-600 font-bold border-none bg-transparent cursor-pointer underline transition-all"
              >
                Remove Photo
              </button>
            )}
          </div>
        ) : (
          <div className="relative flex-shrink-0">
            <div 
              onClick={() => {
                if (profilePreviewUrl) setIsPreviewOpen(true);
              }}
              className={`w-24 h-24 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-100 ${
                profilePreviewUrl ? "cursor-pointer hover:opacity-90 active:scale-95 transition-all duration-200" : ""
              }`}
            >
              {profilePreviewUrl ? (
                <img src={profilePreviewUrl} alt={profile?.user?.fullName || user?.fullName} className="w-full h-full object-cover" />
              ) : (
                <UserCircle size={64} className="text-slate-400" />
              )}
            </div>
          </div>
        )}

        {/* Info */}
        <div className="flex-1 flex flex-col gap-1.5">
          {isEditing ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => {
                    setFullNameInput(e.target.value);
                    if (errors.fullName) setErrors(prev => ({ ...prev, fullName: null }));
                  }}
                  onBlur={resetZoomOnBlur}
                  maxLength={50}
                  className={`w-full border rounded-xl px-3 py-2 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 transition-all ${
                    errors.fullName 
                      ? "border-red-500 focus:ring-red-500/20 focus:border-red-500" 
                      : "border-slate-200 focus:ring-amber-500/20 focus:border-amber-500"
                  }`}
                  placeholder="Enter full name"
                />
                <div className="flex justify-between items-center mt-1">
                  {errors.fullName ? (
                    <p className="text-[10px] text-red-500 font-bold pl-1">{errors.fullName}</p>
                  ) : (
                    <div />
                  )}
                  <div className="text-[10px] font-bold text-slate-400">
                    {fullNameInput.length}/50 characters
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  value={userNameInput}
                  onChange={(e) => {
                    setUserNameInput(e.target.value);
                    if (errors.userName) setErrors(prev => ({ ...prev, userName: null }));
                  }}
                  onBlur={resetZoomOnBlur}
                  maxLength={50}
                  className={`w-full border rounded-xl px-3 py-2 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 transition-all ${
                    errors.userName 
                      ? "border-red-500 focus:ring-red-500/20 focus:border-red-500" 
                      : "border-slate-200 focus:ring-amber-500/20 focus:border-amber-500"
                  }`}
                  placeholder="Enter username"
                />
                <div className="flex justify-between items-center mt-1">
                  {errors.userName ? (
                    <p className="text-[10px] text-red-500 font-bold pl-1">{errors.userName}</p>
                  ) : (
                    <div />
                  )}
                  <div className="text-[10px] font-bold text-slate-400">
                    {userNameInput.length}/50 characters
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight font-jakarta">{profile?.user?.fullName || user?.fullName || "User"}</h2>
              <p className="text-xs text-slate-400 font-semibold italic -mt-1.5">@{profile?.user?.userName || user?.userName || "username"}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                  <UserCheck size={14} className="text-slate-400" />
                  <span>Role: Admin</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* About Me Card */}
      <div className="relative bg-white border border-slate-100/85 rounded-2xl shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-850 tracking-wide font-jakarta uppercase mb-4">About Me</h3>
        {isEditing ? (
          <>
            <textarea
              value={bioInput}
              onChange={(e) => {
                setBioInput(e.target.value);
                if (errors.bio) setErrors(prev => ({ ...prev, bio: null }));
              }}
              onBlur={resetZoomOnBlur}
              maxLength={300}
              className={`w-full border rounded-xl px-4 py-3 text-xs text-slate-700 bg-white outline-none focus:ring-2 transition-all resize-none font-medium ${
                errors.bio 
                  ? "border-red-500 focus:ring-red-500/20 focus:border-red-500" 
                  : "border-slate-200 focus:ring-amber-500/20 focus:border-amber-500"
              }`}
              rows={5}
              placeholder="Write bio details..."
            />
            <div className="flex justify-between items-center mt-1">
              {errors.bio ? (
                <p className="text-[10px] text-red-500 font-bold pl-1">{errors.bio}</p>
              ) : (
                <div />
              )}
              <div className={`text-[10px] font-bold ${bioInput.length > 300 ? "text-red-500" : "text-slate-400"}`}>
                {bioInput.length}/300 characters
              </div>
            </div>
          </>
        ) : (
          <p className="text-slate-600 text-xs leading-relaxed max-w-2xl font-medium whitespace-pre-line">
            {bioInput || "No bio provided yet. Click 'Edit Profile' to write a bio!"}
          </p>
        )}
      </div>

      {/* Account Details Card */}
      <div className="relative bg-white border border-slate-100/85 rounded-2xl shadow-sm p-6 flex flex-col gap-4">
        <h3 className="text-sm font-bold text-slate-850 tracking-wide font-jakarta uppercase border-b border-slate-100 pb-3">Account Details</h3>

        {isEditing ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email (Read Only) */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                value={profile?.user?.email || user?.email || ""}
                disabled
                className="w-full border border-slate-200 bg-slate-55 text-slate-400 rounded-xl px-4 py-2.5 text-xs outline-none cursor-not-allowed font-semibold"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Phone Number</label>
              <input
                type="text"
                value={phoneNumberInput}
                onChange={(e) => {
                  const rawVal = e.target.value;
                  const hasInvalid = /[^\d\s\-()+]/g.test(rawVal);
                  const cleanVal = rawVal.replace(/[^\d\s\-()+]/g, "");
                  setPhoneNumberInput(cleanVal);
                  if (hasInvalid) {
                    setErrors(prev => ({ ...prev, phoneNumber: "Please enter numbers only." }));
                  } else {
                    if (errors.phoneNumber) setErrors(prev => ({ ...prev, phoneNumber: null }));
                  }
                }}
                onBlur={resetZoomOnBlur}
                maxLength={20}
                placeholder="Enter phone number"
                className={`w-full border rounded-xl px-4 py-2.5 text-xs text-slate-800 bg-white outline-none focus:ring-2 transition-all font-semibold ${
                  errors.phoneNumber 
                    ? "border-red-500 focus:ring-red-500/20 focus:border-red-500" 
                    : "border-slate-200 focus:ring-amber-500/20 focus:border-amber-500"
                }`}
              />
              {errors.phoneNumber && (
                <p className="text-[10px] text-red-500 font-bold mt-1 pl-1">{errors.phoneNumber}</p>
              )}
            </div>



            {/* Gender */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Gender</label>
              <div className="flex gap-2 mt-1">
                {["male", "female", "other"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenderInput(g)}
                    className={`px-4 py-2 rounded-full text-xs font-bold capitalize transition border cursor-pointer ${genderInput === g
                        ? "bg-slate-900 border-slate-900 text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs font-semibold">
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Email Address</p>
              <p className="text-slate-800 font-bold">{profile?.user?.email || user?.email || "Not provided"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Phone Number</p>
              <p className="text-slate-800 font-bold">{profile?.user?.phoneNumber || user?.phoneNumber || "Not provided"}</p>
            </div>

            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Gender</p>
              <p className="text-slate-800 capitalize font-bold">{profile?.user?.gender || user?.gender || "Not specified"}</p>
            </div>
          </div>
        )}
      </div>

      {/* Tab Selection & Courses list */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/85 overflow-hidden flex flex-col min-h-[450px]">
        <div className="flex border-b border-slate-100 bg-slate-50/50 p-2">
          <button
            onClick={() => setActiveTab('teaching')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${activeTab === 'teaching'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-100'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
          >
            <BookOpen size={14} />
            Teaching ({createdCourses?.length || 0})
          </button>

          <button
            onClick={() => setActiveTab('learning')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${activeTab === 'learning'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-100'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
          >
            <GraduationCap size={14} />
            Learning ({enrolledCourses?.length || 0})
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 flex-1 flex flex-col">
          {coursesLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center min-h-[200px] gap-2">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-500 text-xs font-semibold">Loading courses...</p>
            </div>
          ) : (
            <>
              {/* Teaching Tab Panel */}
              {activeTab === 'teaching' && (
                <div className="flex-1 flex flex-col">
                  {(!createdCourses || createdCourses.length === 0) ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                      <BookOpen size={40} className="text-slate-300 mb-2 animate-bounce" />
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">No Courses Created</p>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-xs font-semibold">You have not registered or created any courses on the platform.</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center w-full gap-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 justify-items-center gap-6 w-full">
                        {createdCourses.map(course => {
                          const safeRating = Number(course.avgRating) || 0;
                          const hasRating = safeRating > 0;
                          const fullStars = Math.floor(safeRating);
                          const hasHalfStar = safeRating - fullStars >= 0.1;
                          const visibleFullStars = Math.min(fullStars, 5);
                          const showHalfStar = visibleFullStars < 5 && hasHalfStar;
                          const formattedRating = hasRating ? Math.floor(safeRating * 10) / 10 : 0;
                          return (
                            <Link
                              key={course.id}
                              to={`/courses/${course.id}`}
                              className="w-full max-w-[290px] max-sm:max-w-[260px] border border-gray-300 dark:border-slate-800 rounded-xl relative shadow-lg bg-white dark:bg-slate-900 overflow-hidden transition-transform hover:-translate-y-1 block text-inherit no-underline hover:text-inherit"
                            >
                              <div className="relative">
                                <img
                                  alt={course.title_en || "Course thumbnail"}
                                  className="h-[190px] w-full object-cover"
                                  src={course.thumbnailUrl || "https://i.pinimg.com/1200x/01/7c/44/017c44c97a38c1c4999681e28c39271d.jpg"}
                                />
                                <span className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${(course.status === 'Approved' || course.status === 'published') ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                    (course.status === 'Pending' || course.status === 'pending review') ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                      (course.status?.toLowerCase() === 'rejected') && course.rejected_reason?.startsWith("Change Request:") ? 'bg-orange-100 text-orange-800 border border-orange-200' :
                                        (course.status?.toLowerCase() === 'rejected') ? 'bg-red-100 text-red-800 border border-red-200' :
                                          'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}>
                                  {(course.status?.toLowerCase() === 'rejected') && course.rejected_reason?.startsWith("Change Request:") ? 'Needs Changes' : course.status}
                                </span>
                              </div>
                              <div className="p-4 md:p-5">
                                <div className="text-orange-500 text-base lg:text-lg font-bold line-clamp-2">{course.title_en}</div>
                                <div className="text-sm text-gray-700 dark:text-slate-350 mt-1 line-clamp-2">{course.description || "No description provided."}</div>
                                <div className="text-xs md:text-sm text-gray-500 dark:text-slate-400 mt-1 truncate">{profile?.user?.fullName || user?.fullName || 'Instructor'}</div>
                                <div className="flex justify-between items-center mt-3 gap-2">
                                  <div className="text-[10px] md:text-xs text-orange-500 flex gap-1 items-center min-w-0">
                                    {hasRating ? (
                                      <>
                                        <span>{formattedRating.toFixed(1)}</span>
                                        <span className="flex items-center gap-[2px]">
                                          {Array.from({ length: visibleFullStars }).map((_, i) => <span key={i}>★</span>)}
                                          {showHalfStar && <span>½</span>}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-gray-400 whitespace-nowrap font-bold">No rating</span>
                                    )}
                                    <span className="text-gray-400 truncate font-semibold">({course.totalStudents || 0})</span>
                                  </div>
                                  <div className="font-bold text-sm md:text-base text-slate-850 dark:text-slate-205 shrink-0">
                                    {course.price > 0 ? `$${parseFloat(course.price).toFixed(2)}` : 'Free'}
                                  </div>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Learning Tab Panel */}
              {activeTab === 'learning' && (
                <div className="flex-1 flex flex-col">
                  {(!enrolledCourses || enrolledCourses.length === 0) ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                      <GraduationCap size={40} className="text-slate-300 mb-2 animate-bounce" />
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">No Enrolled Courses</p>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-xs font-semibold">You have not enrolled or purchased any learning courses.</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center w-full gap-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 justify-items-center gap-6 w-full">
                        {enrolledCourses.map(enr => {
                          const course = enr.course;
                          if (!course) return null;
                          const safeRating = Number(course.avgRating) || 0;
                          const hasRating = safeRating > 0;
                          const fullStars = Math.floor(safeRating);
                          const hasHalfStar = safeRating - fullStars >= 0.1;
                          const visibleFullStars = Math.min(fullStars, 5);
                          const showHalfStar = visibleFullStars < 5 && hasHalfStar;
                          const formattedRating = hasRating ? Math.floor(safeRating * 10) / 10 : 0;
                          return (
                            <Link
                              key={enr.id}
                              to={`/courses/${course.id}`}
                              className="w-full max-w-[290px] max-sm:max-w-[260px] border border-gray-300 dark:border-slate-800 rounded-xl relative shadow-lg bg-white dark:bg-slate-900 overflow-hidden transition-transform hover:-translate-y-1 block text-inherit no-underline hover:text-inherit"
                            >
                              <div className="relative">
                                <img
                                  alt={course.title_en || "Course thumbnail"}
                                  className="h-[190px] w-full object-cover"
                                  src={course.thumbnailUrl || "https://i.pinimg.com/1200x/01/7c/44/017c44c97a38c1c4999681e28c39271d.jpg"}
                                />
                                <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Enrolled
                                </span>
                              </div>
                              <div className="p-4 md:p-5">
                                <div className="text-orange-500 text-base lg:text-lg font-bold line-clamp-2">{course.title_en}</div>
                                <div className="text-sm text-gray-700 dark:text-slate-350 mt-1 line-clamp-2">{course.description || "No description provided."}</div>
                                <div className="text-xs md:text-sm text-gray-500 dark:text-slate-400 mt-1 truncate">{course.teacher?.fullName || 'Instructor'}</div>
                                <div className="flex justify-between items-center mt-3 gap-2">
                                  <div className="text-[10px] md:text-xs text-orange-500 flex gap-1 items-center min-w-0">
                                    {hasRating ? (
                                      <>
                                        <span>{formattedRating.toFixed(1)}</span>
                                        <span className="flex items-center gap-[2px]">
                                          {Array.from({ length: visibleFullStars }).map((_, i) => <span key={i}>★</span>)}
                                          {showHalfStar && <span>½</span>}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-gray-400 whitespace-nowrap font-bold">No rating</span>
                                    )}
                                    <span className="text-gray-400 truncate font-semibold">({course.totalStudents || 0})</span>
                                  </div>
                                  <div className="font-bold text-sm md:text-base text-slate-850 dark:text-slate-205 shrink-0">
                                    {course.price > 0 ? `$${parseFloat(course.price).toFixed(2)}` : 'Free'}
                                  </div>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>

                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Profile Image Preview Modal */}
      {isPreviewOpen && profilePreviewUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm transition-all duration-300"
          onClick={() => setIsPreviewOpen(false)}
        >
          <div className="absolute top-4 right-4 text-white hover:text-slate-200 cursor-pointer p-2 z-[60]">
            <X size={24} />
          </div>
          <img 
            src={profilePreviewUrl} 
            alt="Profile Preview" 
            className="w-[320px] h-[320px] sm:w-[400px] sm:h-[400px] md:w-[480px] md:h-[480px] max-w-[90vw] max-h-[90vh] object-cover rounded-3xl shadow-2xl animate-zoomIn"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}

export default AdminProfilePage
