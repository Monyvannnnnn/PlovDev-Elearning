import React, { useState, useEffect, useContext } from 'react'
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom'
import { 
  ArrowLeft, 
  User, 
  BookOpen, 
  GraduationCap, 
  Lock, 
  Unlock, 
  UserCheck
} from 'lucide-react'
import { getAdminUserById } from '../../services/Admin.service'
import AuthContext from '../../context/AuthContext'
import { toast } from 'react-toastify'

const AdminUserDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [data, setData] = useState(null);
  
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'teaching';

  const setActiveTab = (tabValue) => {
    setSearchParams({ tab: tabValue }, { replace: true });
  };

  const [isOnline, setIsOnline] = useState(false);
  const [teachingLimit, setTeachingLimit] = useState(4);
  const [learningLimit, setLearningLimit] = useState(4);

  useEffect(() => {
    const fetchUserDetails = async () => {
      setLoading(true);
      try {
        const response = await getAdminUserById(id);
        setData(response);
        setErrorMsg('');
      } catch (err) {
        console.error("Error fetching user details:", err);
        setErrorMsg(err.message || 'Failed to retrieve user details.');
        toast.error("Error loading user profile details.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, [id]);

  // Auto-switch to learning tab if user has no teaching courses but has enrolled courses
  useEffect(() => {
    if (data && !searchParams.get('tab')) {
      if (data.createdCourses?.length === 0 && data.enrolledCourses?.length > 0) {
        setSearchParams({ tab: 'learning' }, { replace: true });
      }
    }
  }, [data, searchParams, setSearchParams]);

  // Handle WebSocket online tracking for this specific user
  useEffect(() => {
    if (!socket) return;

    socket.emit("get_online_users"); // Request list
    
    socket.on("online_users_list", (list) => {
      setIsOnline(list.includes(id));
    });

    socket.on("user_status_change", ({ userId, status }) => {
      if (userId === id) {
        setIsOnline(status === "online");
      }
    });

    return () => {
      socket.off("online_users_list");
      socket.off("user_status_change");
    };
  }, [socket, id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-bold text-sm">Loading user profile details...</p>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center bg-white rounded-xl shadow-sm border border-slate-100">
        <h2 className="text-xl font-bold text-red-500">Error Loading Profile</h2>
        <p className="text-slate-600 max-w-md">{errorMsg || 'User not found.'}</p>
        <button 
          onClick={() => navigate('/admin/users')}
          className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-lg transition shadow-sm text-xs cursor-pointer"
        >
          Back to User List
        </button>
      </div>
    );
  }

  const { user, createdCourses, enrolledCourses } = data;
  const userProfile = user?.userProfile;

  return (
    <div className="relative w-full max-w-4xl mx-auto flex flex-col gap-6 pb-12 font-sans animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Header welcome banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100/85 p-6 rounded-2xl shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/admin/users')}
            className="p-2 border border-slate-200 bg-white rounded-full text-slate-600 hover:bg-slate-50 duration-200 cursor-pointer shadow-sm flex items-center justify-center"
            title="Back to User List"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta">User Profile</h1>
            <p className="text-xs text-slate-500 font-semibold mt-1">Manage and view user profile details and learning/teaching history.</p>
          </div>
        </div>
      </div>

      {/* Profile Card */}
      <div className="relative bg-white border border-slate-100/85 rounded-2xl p-6 flex items-center gap-6 shadow-sm">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-100">
            {userProfile?.profileUrl ? (
              <img src={userProfile.profileUrl} alt={user.fullName || user.userName} className="w-full h-full object-cover" />
            ) : (
              <User size={44} className="text-slate-400" />
            )}
          </div>
          {/* Online Indicator Badge on Avatar */}
          <span className={`absolute bottom-0 right-1 block h-5.5 w-5.5 rounded-full border-4 border-white ${
            isOnline ? 'bg-green-500 animate-pulse' : 'bg-slate-400'
          }`} />
        </div>

        {/* Info */}
        <div className="flex-1 flex flex-col gap-1.5">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight font-jakarta">{user.fullName || 'No Name Provided'}</h2>
          <p className="text-xs text-slate-400 font-semibold italic -mt-1.5">@{user.userName || 'username'}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
              <UserCheck size={14} className="text-slate-400" />
              <span>Role: {user.role}</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
              {user.is_blocked ? (
                <>
                  <Lock size={14} className="text-slate-400" />
                  <span>Account: Blocked</span>
                </>
              ) : (
                <>
                  <Unlock size={14} className="text-slate-400" />
                  <span>Account: Active</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
              <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>Status: {isOnline ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* About Me Section Card */}
      <div className="relative bg-white border border-slate-100/85 rounded-2xl shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-850 tracking-wide font-jakarta uppercase mb-4">ABOUT ME</h3>
        <p className="text-slate-600 text-xs leading-relaxed max-w-2xl font-medium whitespace-pre-line">
          {userProfile?.bio || "No bio description written yet."}
        </p>
      </div>

      {/* Account Details Card */}
      <div className="relative bg-white border border-slate-100/85 rounded-2xl shadow-sm p-6 flex flex-col gap-4">
        <h3 className="text-sm font-bold text-slate-850 tracking-wide font-jakarta uppercase border-b border-slate-100 pb-3">ACCOUNT DETAILS</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs font-semibold">
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Email Address</p>
            <p className="text-slate-800 font-bold">{user.email || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Phone Number</p>
            <p className="text-slate-800 font-bold">{user.phoneNumber || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">GitHub Profile</p>
            {userProfile?.github_url ? (
              <a
                href={userProfile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-500 hover:text-amber-600 no-underline font-bold"
              >
                {userProfile.github_url}
              </a>
            ) : (
              <p className="text-slate-400 italic">Not linked</p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Gender</p>
            <p className="text-slate-800 capitalize font-bold">{user.gender || 'Not specified'}</p>
          </div>
        </div>
      </div>

      {/* Tab Selection & Courses list */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/85 overflow-hidden flex flex-col min-h-[450px]">
        <div className="flex border-b border-slate-100 bg-slate-50/50 p-2">
          <button 
            onClick={() => setActiveTab('teaching')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === 'teaching' 
                ? 'bg-white text-slate-900 shadow-sm border border-slate-100' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
            }`}
          >
            <BookOpen size={14} />
            Teaching ({createdCourses?.length || 0})
          </button>
          
          <button 
            onClick={() => setActiveTab('learning')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === 'learning' 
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
          {/* Teaching Tab Panel */}
          {activeTab === 'teaching' && (
            <div className="flex-1 flex flex-col">
              {(!createdCourses || createdCourses.length === 0) ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                  <BookOpen size={40} className="text-slate-300 mb-2 animate-bounce" />
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">No Courses Created</p>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-xs font-semibold">This user has not registered or created any courses on the platform.</p>
                </div>
              ) : (
                <div className="flex flex-col items-center w-full gap-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 justify-items-center gap-6 w-full">
                    {createdCourses.slice(0, teachingLimit).map(course => {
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
                              src={
                                course.thumbnailUrl ||
                                "https://i.pinimg.com/1200x/01/7c/44/017c44c97a38c1c4999681e28c39271d.jpg"
                              }
                            />
                            <span className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              (course.status === 'Approved' || course.status === 'published') ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                              (course.status === 'Pending' || course.status === 'pending review') ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                              (course.status?.toLowerCase() === 'rejected') && course.rejected_reason?.startsWith("Change Request:") ? 'bg-orange-100 text-orange-800 border border-orange-200' :
                              (course.status?.toLowerCase() === 'rejected') ? 'bg-red-100 text-red-800 border border-red-200' :
                              'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}>
                              {(course.status?.toLowerCase() === 'rejected') && course.rejected_reason?.startsWith("Change Request:") ? 'Needs Changes' : course.status}
                            </span>
                          </div>

                          <div className="p-4 md:p-5">
                            <div className="text-orange-500 text-base lg:text-lg font-bold line-clamp-2">
                              {course.title_en}
                            </div>
                            <div className="text-sm text-gray-700 dark:text-slate-350 mt-1 line-clamp-2">
                              {course.description || "No description provided."}
                            </div>
                            <div className="text-xs md:text-sm text-gray-500 dark:text-slate-400 mt-1 truncate">
                              {user.fullName || 'Instructor'}
                            </div>

                            <div className="flex justify-between items-center mt-3 gap-2">
                              <div className="text-[10px] md:text-xs text-orange-500 flex gap-1 items-center min-w-0">
                                {hasRating ? (
                                  <>
                                    <span>{formattedRating.toFixed(1)}</span>
                                    <span className="flex items-center gap-[2px]">
                                      {Array.from({ length: visibleFullStars }).map((_, index) => (
                                        <span key={`star-${index}`}>★</span>
                                      ))}
                                      {showHalfStar && <span>½</span>}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-gray-400 whitespace-nowrap font-bold">No rating</span>
                                )}
                                <span className="text-gray-400 truncate font-semibold">({course.totalStudents || 0})</span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="font-bold text-sm md:text-base text-slate-850 dark:text-slate-205">
                                  {course.price > 0 ? `$${parseFloat(course.price).toFixed(2)}` : 'Free'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                  {createdCourses.length > teachingLimit && (
                    <button 
                      onClick={() => setTeachingLimit(prev => prev + 4)}
                      className="mt-2 px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-lg duration-200 transition-colors shadow-sm border border-yellow-500 text-xs font-bold cursor-pointer"
                    >
                      See More
                    </button>
                  )}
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
                  <p className="text-[11px] text-slate-500 mt-1 max-w-xs font-semibold">This user has not enrolled or purchased any learning courses.</p>
                </div>
              ) : (
                <div className="flex flex-col items-center w-full gap-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 justify-items-center gap-6 w-full">
                    {enrolledCourses.slice(0, learningLimit).map(enr => {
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
                              src={
                                course.thumbnailUrl ||
                                "https://i.pinimg.com/1200x/01/7c/44/017c44c97a38c1c4999681e28c39271d.jpg"
                              }
                            />
                            <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-250">
                              Enrolled
                            </span>
                          </div>

                          <div className="p-4 md:p-5">
                            <div className="text-orange-500 text-base lg:text-lg font-bold line-clamp-2">
                              {course.title_en}
                            </div>
                            <div className="text-sm text-gray-700 dark:text-slate-350 mt-1 line-clamp-2">
                              {course.description || "No description provided."}
                            </div>
                            <div className="text-xs md:text-sm text-gray-500 dark:text-slate-400 mt-1 truncate">
                              {course.teacher?.fullName || 'Instructor'}
                            </div>

                            <div className="flex justify-between items-center mt-3 gap-2">
                              <div className="text-[10px] md:text-xs text-orange-500 flex gap-1 items-center min-w-0">
                                {hasRating ? (
                                  <>
                                    <span>{formattedRating.toFixed(1)}</span>
                                    <span className="flex items-center gap-[2px]">
                                      {Array.from({ length: visibleFullStars }).map((_, index) => (
                                        <span key={`star-${index}`}>★</span>
                                      ))}
                                      {showHalfStar && <span>½</span>}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-gray-400 whitespace-nowrap font-bold">No rating</span>
                                )}
                                <span className="text-gray-400 truncate font-semibold">({course.totalStudents || 0})</span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="font-bold text-sm md:text-base text-slate-850 dark:text-slate-205">
                                  {course.price > 0 ? `$${parseFloat(course.price).toFixed(2)}` : 'Free'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                  {enrolledCourses.length > learningLimit && (
                    <button 
                      onClick={() => setLearningLimit(prev => prev + 4)}
                      className="mt-2 px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-lg duration-200 transition-colors shadow-sm border border-yellow-500 text-xs font-bold cursor-pointer"
                    >
                      See More
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminUserDetailPage;
