# TayaWidget

**by Tama-ID** · A social app foundation for Android and iOS.

TayaWidget is built with React Native + Expo. Its visual identity uses an original dark-purple palette and iOS-inspired Liquid Glass surfaces. It intentionally does not include Reels.

## Version 0.3.1

### Included
- Existing Home, Story preview, Chat list, TayaFlame display, Search, Profile, Settings and About screens.
- Liquid Glass-inspired blur and gradient surfaces.
- Individual TayaFlame display per conversation (sample values only).
- Email OTP sign-in and Google OAuth sign-in flow using Supabase Auth.
- Persistent Supabase sessions and automatic profile creation on signup.
- EAS build profiles for Android and iOS.
- Initial Supabase schema with RLS enabled and a non-recursive conversation-membership helper.
- App metadata, camera/photo permission descriptions, `.env.example`, and TypeScript check script.

### Important: current implementation status
This is an **early connected foundation**, not yet a launch-ready social network. Email OTP and Google sign-in flows are implemented in the app source, but they still require the matching Supabase and Google OAuth configuration and a real-device test. Feed posts, story uploads, realtime chat UI, follows, notifications, moderation and server-calculated TayaFlame are not yet implemented; existing sample users, posts, counts and streak values are demo content. Do not advertise those unfinished features as working.

## Setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env` and fill in the Supabase Project URL and publishable/anon key.
3. In Supabase SQL Editor, review and run `supabase/schema.sql`. It creates the tables, RLS policies, and an auth trigger that creates a profile after signup.
4. In Supabase Authentication > URL Configuration, add `tayawidget://auth/callback` to the allowed redirect URLs.
5. In Supabase Authentication > Providers > Email, enable Email. Configure the email template to send the numeric token using `{{ .Token }}`. Configure a supported SMTP provider for reliable public delivery; Supabase's default email sender has low limits.
6. In Supabase Authentication > Providers > Google, enable Google and enter the Web OAuth Client ID and Client Secret. In Google Cloud, add `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback` as the authorized redirect URI.
7. Install dependencies and start Expo:

```bash
npm install
npx expo install
npx expo start
```

For a TypeScript check:

```bash
npm run typecheck
```

## Setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env`.
3. Fill in the Supabase Project URL and publishable/anon key.
4. In Supabase SQL Editor, review and run `supabase/schema.sql`.
7. Install dependencies and start Expo:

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

Install and configure EAS, then create Android and iOS builds:

```bash
npx eas-cli login
npx eas-cli build --platform all --profile production
```

The `eas.json` includes development, preview and production profiles. iOS App Store distribution requires an Apple Developer account; public Android distribution requires a Google Play developer account. Store submission, privacy disclosures, age rating, review and approval are separate steps. A successful build does not mean the app is already publicly listed.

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
