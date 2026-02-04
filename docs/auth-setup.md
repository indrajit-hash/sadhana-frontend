# Authentication Setup

Sadhana supports multiple authentication methods:

## 1. Email + Password (Default)
- Users can sign up with email and password
- Password must be at least 8 characters
- Email confirmation required for new accounts

## 2. Magic Link (Passwordless)
- Users receive a one-time login link via email
- No password required
- Link expires after single use

## 3. Google OAuth
- One-click sign in with Google
- Recommended for internal @airful.io users
- Automatically assigns "recruiter" role

---

## Supabase Configuration

### Enable Providers

Go to **Supabase Dashboard** → Authentication → Providers:

### Google OAuth
1. Enable Google provider
2. Add your Google OAuth credentials (Client ID + Secret)
3. Set redirect URL: `https://your-domain.com/auth/callback`
4. For local dev: `http://localhost:3000/auth/callback`

### Email Settings (for Magic Link)
1. Go to Authentication → Email Templates
2. Customize the "Magic Link" template
3. Ensure email provider is configured (SMTP or default)

---

## Role Assignment

The database trigger `handle_new_user()` automatically assigns roles:

| Email Domain | Role | User Type |
|--------------|------|-----------|
| @airful.io | recruiter | internal |
| Any other | candidate | candidate |

---

## Environment Variables

Ensure these are set in your `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

No additional env vars needed for OAuth - configured in Supabase dashboard.

---

## Testing Auth Flows

### Local Development
```bash
npm run dev
```

Test at:
- Login: http://localhost:3000/login
- Signup: http://localhost:3000/signup

### Production
- Login: https://your-domain.com/login
- Signup: https://your-domain.com/signup
