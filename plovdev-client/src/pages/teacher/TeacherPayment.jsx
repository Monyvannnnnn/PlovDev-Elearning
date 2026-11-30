import { useEffect, useState } from "react";
import { getMyEnrolledCourses } from "../../services/Course.service";

export default function TeacherPayment() {
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchPaymentData = async () => {
      setLoading(true);
      try {
        const coursesData = await getMyEnrolledCourses();
        if (isMounted) {
          setEnrolledCourses(coursesData || []);
        }
      } catch (err) {
        console.error("Failed to load payment history:", err);
        if (isMounted) {
          setError("Failed to retrieve payment metrics.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPaymentData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Calculate total spend on purchased courses
  const totalSpend = enrolledCourses.reduce((sum, item) => {
    const priceVal = parseFloat(item.course?.price || 0);
    return sum + priceVal;
  }, 0);

  return (
    <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">
      
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner animate-entrance">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">Payment Transactions</h1>
          <p className="text-xs text-slate-805 dark:text-slate-350 font-semibold mt-1">Review your payout balance and course enrollment transaction logs.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-200 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Payment Summary Panel */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 p-6 flex flex-col sm:flex-row sm:items-center justify-start gap-12 sm:gap-24">
        <div>
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest font-jakarta mb-1">Total spend on courses</p>
          <p className="text-3xl font-black text-slate-900 leading-none">
            ${loading ? "..." : totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-slate-400 font-semibold mt-1.5">
            Purchased courses count: <span className="text-slate-900 font-bold">{loading ? "..." : enrolledCourses.length}</span>
          </p>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden w-full mt-2">
        <div className="overflow-x-auto w-full">
          {loading ? (
            <div className="text-center py-20 text-gray-400 font-medium">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              Loading transactions...
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Invoice ID</th>
                  <th className="py-4 px-6">Course purchased</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Payment Method</th>
                  <th className="py-4 px-6">Price</th>
                  <th className="py-4 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                {enrolledCourses.map((enrollment, index) => {
                  const course = enrollment.course || {};
                  const priceVal = parseFloat(course.price || 0);
                  const formattedPrice = priceVal === 0 ? "Free" : `$${priceVal.toFixed(2)}`;

                  return (
                    <tr key={enrollment.id || index} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6 text-slate-550 font-mono max-w-[180px] truncate" title={`TXN-${String(enrollment.payment?.transaction_id || enrollment.id).toUpperCase()}`}>
                        TXN-{String(enrollment.payment?.transaction_id || enrollment.id).toUpperCase()}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {course.thumbnailUrl ? (
                            <img
                              src={course.thumbnailUrl}
                              alt={course.title_en}
                              className="w-12 h-9 rounded-md object-cover flex-shrink-0 border border-slate-100"
                            />
                          ) : (
                            <div className="w-12 h-9 bg-amber-400 rounded-md flex-shrink-0" />
                          )}
                          <span className="text-slate-800 font-bold">{course.title_en}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-500">
                        {(() => {
                          const dateObj = new Date(enrollment.enrollmentAt || enrollment.createdAt);
                          const dateStr = dateObj.toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' });
                          const timeStr = dateObj.toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit', hour12: true });
                          return (
                            <div className="flex flex-col">
                              <span className="text-slate-800 font-bold">{dateStr}</span>
                              <span className="text-[10px] text-slate-400 font-normal mt-0.5">{timeStr}</span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-4 px-6 text-slate-700 uppercase font-bold">
                        {(() => {
                          const method = enrollment.payment?.payment_method;
                          let displayMethod = "N/A";
                          
                          if (method) {
                            const upperMethod = method.toUpperCase();
                            if (upperMethod === "STRIPE") {
                              displayMethod = "Stripe";
                            } else if (upperMethod === "ABA PAYWAY" || upperMethod === "ABA") {
                              displayMethod = "ABA PayWay";
                            } else {
                              displayMethod = method;
                            }
                          } else if (priceVal === 0) {
                            displayMethod = "Free";
                          } else {
                            const txId = enrollment.payment?.transaction_id || "";
                            if (txId.startsWith("pi_") || txId.startsWith("cs_")) {
                              displayMethod = "Stripe";
                            } else if (txId) {
                              displayMethod = "ABA PayWay";
                            }
                          }

                          return displayMethod;
                        })()}
                      </td>
                      <td className="py-4 px-6 text-slate-900 font-bold">{formattedPrice}</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-green-50 text-green-605 border border-green-100 text-[10px] font-bold">
                          Completed
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {enrolledCourses.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-16 text-slate-400">
                      No purchased transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
