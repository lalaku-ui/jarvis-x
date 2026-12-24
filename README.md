# JARVIS X

A cinematic, responsive JARVIS-inspired interface: animated shader fog, an interactive Three.js arc-reactor concept, optional local hand tracking, Firebase sign-in hooks, and browser speech synthesis. The public landing page and demo work without authentication.

## Development

Requirements: Node.js 22+ and npm.

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Authentication configuration

The public demo works without Firebase. To enable real Google OAuth and email/password accounts:

1. At `console.firebase.google.com`, create a Firebase project and choose **Add app → Web** in Project settings → General.
2. Open **Build → Authentication → Get started → Sign-in method**, enable **Google** (choose a support email) and **Email/Password**, and save each provider.
3. In **Authentication → Settings → Authorized domains**, add `lalaku-ui.github.io` (the hostname only; do not include `https://` or `/jarvis-x/`). Add `localhost` for development if it is not already present.
4. In **Project settings → General → Your apps → SDK setup and configuration**, copy the web app's `apiKey`, `authDomain`, `projectId`, and `appId`. Copy `.env.example` to `.env.local` and set those four values locally, then restart Vite.
5. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and create `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` with those matching values. Push or rerun **Deploy to GitHub Pages** to publish them into the static client bundle.
6. In Google Cloud Console, confirm the Firebase-managed OAuth client has the GitHub Pages hostname listed in its authorized JavaScript origins if prompted by the OAuth setup.

These are public browser-app identifiers, not private credentials. Restrict the API key by website referrer and the APIs you use. Never add Firebase Admin SDK service-account keys or private OAuth client secrets to browser code or GitHub Actions variables. Firebase Authentication enforces account authentication; configure server-side security rules before storing protected user data.

Email/password authentication uses Firebase Authentication and its persistent browser session. Google sign-in uses Google's OAuth popup; this site never asks for or handles a Google password.

For production builds, set the same `VITE_FIREBASE_*` values as GitHub Actions repository **Variables** (Settings → Secrets and variables → Actions). The values are public client configuration, not admin credentials.

## Hand tracking and 3D

Select **Enable hand tracking** and grant camera access. MediaPipe loads its runtime and model from public CDNs and processes camera frames in the browser; the video is not uploaded by this app. A pinch moves the hand cursor, and separating two tracked hands expands the reactor. Drag or touch the reactor to rotate it when the camera is off. Camera permission requires localhost or HTTPS. If camera access, WebGL, or model loading is unavailable, the interface reports the issue and mouse/touch remains available.

The reactor is an original procedural 3D demonstration model, not an engineering model or a claim about the downloadable JARVIS applications. Its graph shows illustrative demo data.

## GitHub Pages deployment

The workflow in `.github/workflows/deploy.yml` builds the Vite app and deploys `dist` to GitHub Pages when commits are pushed to `main`.

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.
2. Push to `main` or manually run **Deploy to GitHub Pages** under Actions.
3. The project site URL is `https://lalaku-ui.github.io/jarvis-x/`. Add a `CNAME` file and configure DNS in Pages settings if using a custom domain; GitHub Pages provides HTTPS after DNS is verified.
4. Submit `https://lalaku-ui.github.io/jarvis-x/sitemap.xml` to Google Search Console and Yandex Webmaster. Verify ownership using their supported DNS or HTML verification methods.

The workflow uses the official GitHub Pages artifact deployment actions. For stricter supply-chain controls, pin third-party actions to reviewed full commit SHAs.

## Desktop downloads

The requested installer files were not included in the repository or in the supplied attachments. Download buttons are intentionally disabled until the actual files are added and checked. To enable downloads, place verified releases in `public/downloads/`, record checksums and signing status, and update the matching links in `src/App.tsx`. Do not advertise an application signature until it has been independently verified.

## Browser and testing notes

The site uses standard WebGL, Pointer Events, `getUserMedia`, Firebase's browser SDK, and Web Speech APIs. Chrome, Edge, Firefox, Safari, Yandex Browser, and mobile support depends on each browser/device's WebGL, camera, and speech implementation. Camera and voice are optional; test on the actual target browsers and devices before release.

```sh
npm run typecheck
npm run build
npm audit
```

Google Search Console / Yandex Webmaster ownership verification is a deployment-specific step; search indexing is not guaranteed.
