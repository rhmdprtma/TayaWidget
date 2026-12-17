# TayaWidget

**by Tama-ID** · A social app foundation for Android and iOS.

TayaWidget is built with React Native + Expo. Its visual identity uses an original dark-purple palette and iOS-inspired Liquid Glass surfaces. It intentionally does not include Reels.

## Version 0.3.1

### Included
- Existing Home, Story preview, Chat list, TayaFlame display, Search, Profile, Settings and About screens.
- Liquid Glass-inspired blur and gradient surfaces.
- Individual TayaFlame display per conversation (sample values only).
- Email OTP authentication (passwordless) and Google OAuth sign-in, with persistent Supabase sessions and sign-out.
- Initial Supabase schema with RLS enabled and a non-recursive conversation-membership helper.
- App metadata, camera/photo permission descriptions, `.env.example`, and TypeScript check script.

### Important: current implementation status
This repository is still a **UI/backend foundation**, not a launch-ready social network. The visible posts, users, chat previews, counts and streak values are demo data. The current screens do not yet implement account registration/login, email + phone OTP verification, username login, realtime messaging, media upload, or server-calculated TayaFlame. Do not advertise these as working features yet.

The registration requirements planned for the next implementation are: full name, unique username, email, phone number, password and confirmation; verify email and phone; login by email, phone or username; forgot password. Username resolution and phone verification must be implemented securely on the server and tested with the selected Supabase authentication providers. This project does not fake those verification steps.

## Setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env`.
3. Fill in the Supabase Project URL and publishable/anon key.
4. In Supabase SQL Editor, review and run `supabase/schema.sql`.
5. Install dependencies and start Expo:

```bash
npm install
npx expo install
npx expo start
```

For a TypeScript check:

```bash
npm run typecheck
```

## Security notes

- Only use the Supabase publishable/anon key in the mobile app.
- Never put a Supabase `service_role` key in app code, `.env` shipped to clients, or GitHub.
- RLS is enabled for the supplied tables. Conversation creation/membership and TayaFlame updates are deliberately not exposed as unrestricted client writes.
- Before public release, add and test server-side authorization for conversation creation, membership changes, streak calculation, account lookup, rate limits, reporting/blocking and moderation.
- Configure Supabase Auth email and SMS providers before implementing verification. SMS delivery may require a paid provider and may incur costs.
- Configure Storage bucket policies before allowing public media uploads.

## TayaFlame rules planned

Each conversation has an independent streak. Tama–Yana and Tama–Ummu must never share one global counter. Production streaks should be calculated by trusted server-side logic, with documented timezone, daily activity and reset rules. Values currently shown in the UI are examples only.

## Build

Use Expo Application Services (EAS) after configuring the project:

```bash
npx eas-cli login
npx eas-cli build --platform all
```

Publishing to app stores requires the applicable developer accounts and compliance checks.

## Repository

`https://github.com/rhmdprtma/TayaWidget`

## Credits
- **Rahmad Pratama** — Founder & Developer
- **Apriliana** — Special Thanks
- **Tama-ID** — Brand

## Documentation
- Expo: https://docs.expo.dev/
- Supabase: https://supabase.com/docs
- Expo EAS Build: https://docs.expo.dev/build/

---

© 2026 Tama-ID

## Authentication setup (v0.3.1)

This build removes phone-number/SMS authentication from the app. Users can request a one-time 6-digit email code or continue with Google.

1. In Supabase Dashboard, open **Authentication → Providers → Email** and enable email sign-in.
2. Configure SMTP for production email delivery. Supabase's default email service is suitable for limited testing and has sending limits; email OTP is not guaranteed to be unlimited or free at scale.
3. Open **Authentication → Providers → Google**, enable Google, and enter the OAuth Client ID and Client Secret from Google Cloud Console.
4. In Supabase **Authentication → URL Configuration**, add the app redirect URL `tayawidget://` to the allowed redirect URLs. For production, configure the exact redirect URI used by your build.
5. Keep the Supabase URL and publishable/anon key in `.env`. Never place Google Client Secret or Supabase service-role key in the app.
6. Install dependencies with `npm install`, then run `npx expo install expo-auth-session expo-web-browser` and test on a development build.

Google OAuth requires one-time provider setup and a valid OAuth client; it is not enabled merely by adding the button. Configure the correct Google OAuth client IDs/redirect handling for the Expo native app before release.
