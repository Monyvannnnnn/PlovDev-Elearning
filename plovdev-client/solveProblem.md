# Persisting Access Tokens in Frontend Applications

## The Problem

When an access token is stored only in React `useState`, it disappears on every page refresh because component state is not persistent — it resets whenever the component unmounts or the page reloads.

---

## Solutions

### Option 1 — localStorage (simple apps)

Store the token in `localStorage` and initialize state from it:

```js
const [token, setToken] = useState(() => localStorage.getItem('accessToken'));

// On login:
localStorage.setItem('accessToken', token);

// On logout:
localStorage.removeItem('accessToken');
```

### Option 2 — HTTP-only Cookie (production/secure apps)

Have the server set the token as an HTTP-only cookie. The browser persists and sends it automatically. JavaScript cannot read or steal it, making it safe against XSS attacks.

```http
Set-Cookie: accessToken=abc123; HttpOnly; Secure; SameSite=Strict
```

### Option 3 — Zustand with persist middleware (scalable apps)

```js
const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      setToken: (t) => set({ token: t }),
    }),
    { name: 'auth-storage' }
  )
);
```

---

## Key Rule

Never rely on `useState` alone for tokens. Always back it with `localStorage`, a cookie, or a persist-enabled state manager so the token survives page refreshes.

---

## Security Note

Avoid storing tokens in `sessionStorage` or plain JS variables if persistence across tabs or sessions is needed. Prefer HTTP-only cookies in any app handling sensitive data.

---

## Quick Comparison

| Approach | Security | Complexity | Best For |
|---|---|---|---|
| `localStorage` | Medium | Low | Small/simple apps |
| HTTP-only Cookie | High | Requires backend | Production apps |
| Zustand persist | Medium | Low–Medium | Scalable apps |