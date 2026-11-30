# Admin Panel Theme and UI Style Specification

This document details the visual guidelines, layout architecture, animation standards, and synchronization patterns established for the **PlovDev Admin Panel**. Use this specification as a blueprint or prompt template when building new admin features, dashboard sections, or tables.

---

## 1. Core Color System & Theme Palette

*   **Dominant Slate/Dark Neutral:** Used for headings, primary text, and primary dark buttons.
    *   Text: `text-slate-900` (`#0f172a`), `text-slate-800` (`#1e293b`)
    *   Borders/Dividers: `border-slate-100` (`#f1f5f9`), `divide-slate-100`
*   **Golden Amber (Theme Highlights):** Used for filter active states, accents, and important highlights.
    *   Selected list item background: `bg-yellow-50` (`#fef9c3`)
    *   Selected indicator: `bg-yellow-500` (`#eab308`)
    *   Button highlight: `bg-yellow-400 hover:bg-yellow-500 text-slate-900 border-yellow-500`
*   **Status Indicator Colors:**
    *   Active/Online/Published: `text-green-500` (`#22c55e`)
    *   Pending/Reviewing: `text-orange-500` (`#f97316`)
    *   Blocked/Archived/Rejected: `text-red-500` (`#ef4444`)
    *   Inactive/Offline/Draft: `text-slate-400` (`#94a3b8`)

---

## 2. Dashboard Layout & Visual Alignment

To keep the dashboard pages structured and prevent vertical misalignment between components:
*   **Unified Stats Wrapper:** Place key metrics cards and data visualization inside a three-column grid:
    ```jsx
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-5">
      {/* Left: Stats cards grid (col-span-2) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-rows-2 gap-6 lg:col-span-2 lg:h-full">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-xl border border-slate-100 p-5 flex flex-col justify-between h-full min-h-[130px]">
            {/* Stat Card Content */}
          </div>
        ))}
      </div>
      {/* Right: Visualization Donut Chart (col-span-1) */}
      <div className="lg:col-span-1 h-full">
        <DistributionChart statsData={statsData} loading={initialLoading} />
      </div>
    </div>
    ```
*   **Heights:** Stats cards must be set to `h-[120px]` to match the dashboard layout. Do **not** place any trend percentage or comparative subtext elements inside stats cards.

---

## 3. High-Performance Animated Counters

All numerical dashboard cards must use the lightweight `AnimatedCounter` component. It relies on standard browser requestAnimationFrame for high performance and smooth animation:

```jsx
const AnimatedCounter = ({ value, duration = 600 }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const endVal = parseInt(value, 10);
    if (isNaN(endVal)) {
      setCount(value);
      return;
    }
    if (endVal === 0) {
      setCount(0);
      return;
    }

    let startTime = null;
    let frameId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * endVal));

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return <>{count}</>;
};
```

---

## 4. URL SearchParams State Synchronization (Persistence on Refresh)

All table filters, search queries, pagination values, and row limits must synchronize bi-directionally with URL query parameters so state is preserved on page reload or browser back/forward clicks.

### Sync Pattern
1.  **State Initialization:** Initialize React state directly from the current URL SearchParams:
    ```javascript
    const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
    const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
    const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get("page") || "1", 10));
    const [itemsPerPage, setItemsPerPage] = useState(parseInt(searchParams.get("limit") || "10", 10));
    ```
2.  **State -> URL Sync Effect:** Update the URL query params whenever the React filter states change:
    ```javascript
    useEffect(() => {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (statusFilter) params.status = statusFilter;
      if (currentPage !== 1) params.page = String(currentPage);
      if (itemsPerPage !== 10) params.limit = String(itemsPerPage);

      setSearchParams(params, { replace: true });
    }, [searchTerm, statusFilter, currentPage, itemsPerPage, setSearchParams]);
    ```
3.  **URL -> State Sync Effect:** Restore React filter states if URL parameters change externally:
    ```javascript
    useEffect(() => {
      const urlSearch = searchParams.get("search") || "";
      const urlStatus = searchParams.get("status") || "";
      const urlPage = parseInt(searchParams.get("page") || "1", 10);
      const urlLimit = parseInt(searchParams.get("limit") || "10", 10);

      if (urlSearch !== searchTerm) setSearchTerm(urlSearch);
      if (urlStatus !== statusFilter) setStatusFilter(urlStatus);
      if (urlPage !== currentPage) setCurrentPage(urlPage);
      if (urlLimit !== itemsPerPage) setItemsPerPage(urlLimit);
    }, [searchParams]);
    ```

---

## 5. Dropdown Select Elements & Modals

*   **No Native Select Elements:** To prevent layout coordinate shifting bugs, custom React dropdown select lists must be implemented instead of default `<select>` tags.
*   **Backdrop Overlay:** Dropdowns and modals must use a fixed overlay listener to easily handle backdrop clicks:
    ```jsx
    {showDropdown && (
      <div className="fixed inset-0 z-30" onClick={() => setShowDropdown(false)} />
    )}
    ```
*   **Smooth Dropdown Transitions:** Apply scale, translate, and opacity transitions with absolute positions:
    ```jsx
    <div className={`absolute right-0 mt-1.5 w-44 rounded-xl bg-white shadow-xl border border-slate-100 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
      showDropdown 
        ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
        : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
    }`}>
    ```

---

## 6. Table Layout & Container Wrapper

*   **Golden Accent Container:** Wrap the entire table component inside a clean card layout with soft padding and rounded edges:
    ```jsx
    {/* Courses Table Container (Wrapped in Gold-Yellow Border Card) */}
    <div className="mt-3 rounded-xl bg-white shadow-sm overflow-hidden p-1">
      <div className="overflow-x-auto min-h-[240px]">
        <table className="w-full text-left border-collapse">
          {/* Table content */}
        </table>
      </div>
    </div>
    ```
*   **Header Rows:** Table column headers must have uniform letter spacing, upper-cased labels, bold text layouts, and prevent wrapping (`whitespace-nowrap`):
    ```jsx
    <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
    ```
*   **Table Borders & Dividers in Dark Mode:** All table divider lines, cell borders, and horizontal borders must resolve to `#2a2a2a` in dark mode to prevent bright white dividers.

---

## 7. Borderless Chevron Pagination

*   **Page Button Styles:** Pagination buttons in the table footer must be borderless with rounded corners, changing backgrounds dynamically on hover.
    ```jsx
    {/* Page Button */}
    <button
      onClick={() => setCurrentPage(pageNum)}
      className={`w-8 h-8 flex items-center justify-center text-[11px] font-bold rounded-lg transition-all duration-150 ${
        currentPage === pageNum
          ? 'bg-slate-950 text-white shadow-sm cursor-default'
          : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50'
      }`}
    >
      {pageNum}
    </button>
    ```

---

## 8. Prevent Shimmer Layout Shifts (Skeleton Loading)

*   **Table-Inline Loaders:** To prevent tables from collapsing or layout shifting when fetching new pages, the headers should remain visible, and the loader should render inside the `tbody` tag:
    ```jsx
    <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
      {loading ? (
        <tr>
          <td colSpan={8} className="text-center py-12 text-slate-500 font-semibold font-mono">
            Loading data...
          </td>
        </tr>
      ) : (
        // Render data rows
      )}
    </tbody>
    ```
*   **Card Shimmer Skeletons:** Donut charts and analytics widgets should render absolute grey pulsed masks (`animate-pulse`) matching the exact widget size when loading.
