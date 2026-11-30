# Walkthrough: Memory-State Token Auth Integration

This walkthrough details the changes made to handle the authentication flow securely by storing the access token in memory and relying on httpOnly cookies for sessions.

---

## Architecture Overview

Here is how the authentication layers interact:

```mermaid
sequenceDiagram
    participant User/Browser
    participant AuthContext (State)
    participant AuthService (HTTP API)
    participant Express Backend

    Note over User/Browser,Express Backend: 1. Sign In (Local) Flow
    User/Browser->>AuthContext: Submits Form
    AuthContext->>AuthService: loginService({email, password})
    AuthService->>Express Backend: POST /auth/login
    Express Backend-->>AuthService: { accessToken } + Cookie: refreshToken (httpOnly)
    AuthService-->>AuthContext: Return accessToken
    AuthContext->>AuthContext: Store accessToken in memory state

    Note over User/Browser,Express Backend: 2. Google OAuth Callback Flow
    Express Backend->>User/Browser: Redirects to FRONTEND_URL/?token=JWT
    User/Browser->>AuthContext: On Mount (Check URL SearchParams)
    AuthContext->>AuthContext: Extracts Token & Cleans up URL via replaceState()
    AuthContext->>AuthContext: Store accessToken in memory state

    Note over User/Browser,Express Backend: 3. Silent Refresh (Page Reload or every 14m)
    AuthContext->>AuthService: refreshTokenService()
    AuthService->>Express Backend: POST /auth/refreshtoken (sends refreshToken Cookie)
    Express Backend-->>AuthService: { accessToken } + New refreshToken Cookie
    AuthService-->>AuthContext: Returns new accessToken
    AuthContext->>AuthContext: Store new accessToken in memory state

    Note over User/Browser,Express Backend: 4. Registration & OTP Auto-Login Flow
    User/Browser->>AuthContext: Submits Registration Form
    AuthContext->>AuthService: registerService({fullName, email, password})
    AuthService->>Express Backend: POST /auth/register
    Express Backend-->>AuthService: { userId, message }
    AuthContext->>User/Browser: Redirects to OTP Page with userId
    User/Browser->>AuthContext: Submits OTP code
    AuthContext->>AuthService: verifyOtpService({userId, code})
    AuthService->>Express Backend: POST /auth/verify-otp
    Express Backend-->>AuthService: { accessToken } + Cookie: refreshToken (httpOnly)
    AuthService-->>AuthContext: Returns accessToken
    AuthContext->>AuthContext: Store accessToken in memory state
    AuthContext->>User/Browser: Redirects to Homepage (logged in!)
```

---

## Detailed Component Changes

### 1. `src/services/Auth.service.js`

Created the service layer as requested by your team's architecture style. This isolates the raw `fetch` calls and network requests.

- **`loginService`**: Calls `/auth/login` sending email and password. Receives `accessToken` in body and gets the httpOnly `refreshToken` cookie set.
- **`refreshTokenService`**: Calls `/auth/refreshtoken` automatically including cookies via `credentials: "include"`. Returns the refreshed in-memory `accessToken`.
- **`logoutService`**: Revokes the refresh token on the backend and clears browser cookies.
- **`getMeService`**: Retrieves the current authenticated user's details using the in-memory access token.
- **`verifyOtpService`**: Sends the 4-digit code and `userId` to verify the account and return an access token for auto-login.
- **`resendOtpService`**: Resends the 4-digit verification code to the registered email address.

### 2. `src/context/AuthContext.jsx`

Manages all in-memory auth state (`accessToken`, `user` profile, and authentication `loading` state).

- **In-Memory Storage**: The `accessToken` is kept in a React state hook (`useState`) and a local React ref (`useRef`). It is never stored in `localStorage` or `sessionStorage`, protecting against XSS attacks.
- **OAuth Callback Catcher**: On mount, it checks `window.location.search` for `?token=`. If found, it immediately saves it, updates the user profile, and removes the query parameter from the browser's address bar history so users do not bookmark or share the token URL.
- **Silent Refresh**: On initialization (if no query parameter exists), it triggers a background `/auth/refreshtoken` request using HTTP cookies to restore the user session. It also schedules an automated token refresh every 14 minutes.
- **Logout Confirmation Modal**: Handles the visual overlay popup asking the user for confirmation before wiping the local session.

### 3. `src/App.jsx`

- Imported and nested the `AuthProvider` context wrapper inside the `BrowserRouter` wrapper so that pages/hooks can access router navigation contexts (`useNavigate` and `useLocation`) directly from the auth listener.

### 4. `src/components/layout/AuthsForm.jsx`

- Replaced references to the mock api (`../../api/authAPI`) with the real service endpoints from `Auth.service.js`.
- Replaced the direct state mutator from `hooks/useAuth` with the memory-state handler `login(accessToken)` provided by `AuthContext`.

### 5. `src/hooks/useAuth.js`

- Houses the custom `useAuth` hook logic directly, extracting it from `AuthContext` to follow clean separation of concerns. All pages and components consume context state by importing from this hook.

---

## Verification and Testing Flow

1. **Sign In**: Try signing in using a valid test email and password. The system should correctly fetch the token and transition to the homepage.
2. **Page Refresh**: Refresh your page after signing in. Your session should persist silently without forcing you back to `/login` (thanks to the background cookie-based silent refresh).
3. **Google Login**: When running Google Login, the server callback to `/?token=JWT` should instantly capture the token in-memory and clean the browser address bar.
