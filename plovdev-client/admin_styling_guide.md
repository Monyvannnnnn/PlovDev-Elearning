# Admin Dashboard Styling Guide

This guide establishes the mandatory visual design, layout rules, and accessibility standards for the Admin Dashboard in both **Light Mode** and **Dark Mode**.

---

## 1. Light Mode Design Rules

* **Card Backgrounds**: All stats cards, grids, performers lists, charts, and calendar widgets must use a clean white background (`bg-white`) with soft borders (`border-slate-100/85`) and subtle shadow lifts on hover.
* **Trend Indicators**: Do not include percentage comparisons or text trend indicators (such as "12% From last month") inside any stats card boxes; keep metrics cards clean and focused on numbers.
* **Text Contrast**: 
  > [!IMPORTANT]
  > **NEVER use white or light text on a white background.** 
  > In light mode, all text elements inside white containers must be dark:
  > - Titles/Header numbers: `text-slate-950`, `text-black` or `text-slate-900`
  > - Body/Subtext: `text-slate-700` or `text-slate-800`
  > - Informational counts/Status tags: `text-slate-600`
* **Welcome Banner**:
  - The welcome banner must **not** use a heavy, fully saturated solid background (e.g. solid bright yellow).
  - Instead, use a soft gradient fading into white: `bg-gradient-to-r from-amber-100 to-white` with a delicate border `border-amber-300/60`.
  - All text inside the banner must be dark (`text-slate-950` / `text-slate-800`) to guarantee perfect accessibility.
* **Rank Circle Badges**:
  - To visually differentiate positions, rank numbers must use specific styling:
    - **Rank 1**: Gold gradient background (`bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500`) with white text.
    - **Rank 2**: Silver gradient background (`bg-gradient-to-r from-slate-300 via-slate-200 to-slate-400`) with white text.
    - **Rank 3**: Bronze/Brown gradient background (`bg-gradient-to-r from-amber-700 to-amber-900`) with white text.
    - **Ranks 4+**: Subtle neutral background (`bg-slate-100 dark:bg-slate-800`) with high-contrast text (`text-slate-600 dark:text-slate-200`).
  - Numbers inside gold, silver, and bronze badges must always be white: `text-white font-extrabold`. Numbers in ranks 4+ must be dark in light mode, white in dark mode.
* **Date & Status Badges**:
  - Use green border accents and dark green text:
    `bg-emerald-50/40 border-emerald-300/80 text-emerald-800`
  - Pulsing dots inside status indicators must use a green background (`bg-emerald-500`).

---

## 2. Dark Mode Design Rules

* **Page Background**: Forced to solid dark `#000000`.
* **Card backgrounds**: Force all cards, borders, and rounded sections to a uniform dark grey background `#121212` with borders `#2a2a2a`.
* **Table Borders & Dividers**: All horizontal row dividers, cell borders, and header outlines in tables must use a soft dark border color `#2a2a2a` in dark mode to prevent bright white lines from clashing with the dark layout.
* **Text Contrast**: All standard header and body text automatically switches to white `#ffffff` or light slate `#cbd5e1` to provide maximum legibility.
* **Yellow Elements & Buttons**:
  - If a component has a yellow background in dark mode (e.g. `bg-yellow-400`, `bg-amber-400`), it **must keep** its yellow background.
  - All text inside yellow containers in dark mode must be forced to dark slate (`#0f172a`) to ensure readable contrast (never use white text on yellow).
* **Rank Circle Badges**: Ranks 1 to 3 retain their gold/silver/bronze background gradients with white text, and ranks 4+ display light-colored text (`text-slate-200`) inside a dark background (`bg-slate-800`) to guarantee high-fidelity legibility.

---

## 3. Tailwind Dark Mode Integration

To prevent system-level OS preferences from overriding the application's theme choice (which causes hybrid issues like white text rendering on white backgrounds in light mode):
1. **Class-based Strategy**:
   - Always configure Tailwind to use class-based dark mode in the config block:
     ```javascript
     tailwindcss({
       darkMode: 'class',
       ...
     })
     ```
2. **Synchronized State Injection**:
   - Ensure the theme utility function toggles the `dark` class on the root element (`document.documentElement` / `html` tag) in sync with localStorage and the dynmically-injected CSS style rules:
     - Enabled: `document.documentElement.classList.add('dark')`
     - Disabled: `document.documentElement.classList.remove('dark')`
