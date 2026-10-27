This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Account pages

- `/login`: ID and password.
- `/signup`: ID, password, and password confirmation.
- Both forms POST `{ id, password }` through `/api/auth/login` or `/api/auth/signup` to `https://api.perabel.xyz/auth/login` or `/auth/signup`.
- Set `AUTH_API_URL=https://api.perabel.xyz` in `.env.local` to use the remote backend. Restart the development server after changing this setting; configure the same environment variable on your hosting platform for deployment.
- Browser requests still use the frontend origin (for example, `http://localhost:3000/api/auth/login`). The Next.js route forwards them to `https://api.perabel.xyz/auth/login` on the server and manages HttpOnly session cookies.
- Login expects a nonempty `refreshToken` at the JSON root or under `data`. Confirm this response shape against the backend. Tokens and passwords are never returned to the browser JavaScript or stored in localStorage.
- The refresh token is stored in an HttpOnly, SameSite=Lax session cookie (Secure in production). Refreshing the page restores the logged-in UI via `/api/auth/session`; the main page displays the submitted ID and logout button. Browser restart persistence is not guaranteed for session cookies.
- Signup rejects mismatched passwords. Successful signup always redirects to `/login` without creating a session, even if the API returns tokens.
- Logout sends `{ refreshToken }` to `/auth/logout` and clears cookies on success or HTTP 401. Other failures retain the session and show a retryable error.
- Login state reflects refresh-token presence, as requested. This is a UI state check, not token validation or authorization. No refresh/validation endpoint or expiry contract was supplied; protected API calls must still be authenticated by the backend.
