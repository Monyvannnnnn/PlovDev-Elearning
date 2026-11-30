import { useEffect, useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Users, UserCircle, Settings,
  Pencil, Video, Star, Trophy, X
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { getUserProfileService, updateUserProfileService } from "../../services/Profile.service";
import { useNotification } from "../../context/NotificationContext";

export default function TeacherProfile() {
  const { user, accessToken, setUser, isAuthenticated, loading } = useAuth();
  const { showAlert } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  const isVerified = user?.userProfile?.is_verified;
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

  const formatJoinedDate = (dateString) => {
    if (!dateString) return "Apr 2026";
    const date = new Date(dateString);
    const options = { month: 'short', year: 'numeric' };
    return date.toLocaleDateString('en-US', options); // e.g., "Jul 2026"
  };

  const stats = [
    { label: "Total Student",      value: profile?.stats?.totalStudents ?? 0, icon: <Users size={28} /> },
    { label: "Total Courses",      value: profile?.stats?.totalCourses ?? 0,    icon: <Video size={28} /> },
    { label: "Total Certificate",  value: profile?.stats?.totalCertificates ?? 0,    icon: <Trophy size={28} /> },
    { label: "Rating",             value: profile?.stats?.avgRating !== undefined ? parseFloat(profile.stats.avgRating).toFixed(1) : "0.0",  icon: <Star size={28} className="text-amber-400 fill-amber-400" /> },
  ];

  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login", { state: { from: location } });
    }
  }, [isAuthenticated, loading, navigate, location]);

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
        // Fallback to local auth context info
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

        // Update user state so header/dropdown avatar updates immediately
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
    <div className="relative w-full pt-28">
      <div className="flex-1 flex flex-col gap-6 pb-12 font-sans relative">

        {/* Header welcome banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100/85 p-6 rounded-2xl shadow-sm">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta">My Profile</h1>
            <p className="text-xs text-slate-500 font-semibold mt-1">Manage and edit your teacher profile details and biography.</p>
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
                  to="/instructor/setting"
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
                {isVerified && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                      <Video size={14} className="text-slate-400" />
                      <span>Instructor since {profile?.user?.createdAt ? formatJoinedDate(profile.user.createdAt) : "Apr 2026"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                      <Users size={14} className="text-slate-400" />
                      <span>{profile?.stats?.totalStudents ?? 0} Total Students</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-amber-500 font-semibold">
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      <span>{profile?.stats?.avgRating !== undefined ? parseFloat(profile.stats.avgRating).toFixed(1) : "0.0"} Instructor rating</span>
                    </div>
                  </div>
                )}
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
                placeholder="Tell students about yourself..."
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

        {/* Stats Cards */}
        {isVerified && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl shadow-sm border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300">
                <div className="flex items-center gap-2">
                  <span className="text-slate-600">{stat.icon}</span>
                  <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider leading-none font-jakarta">{stat.label}</span>
                </div>
                <div className="flex items-center justify-center mt-2 flex-1">
                  <span className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none font-inter">{stat.value}</span>
                </div>
              </div>
            ))}
          </div>
        )}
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
  );
}
