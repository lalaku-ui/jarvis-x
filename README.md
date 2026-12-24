# JARVIS X

A cinematic, responsive JARVIS X browser experience with animated GLSL fog, an interactive procedural Three.js reactor, optional local MediaPipe hand tracking, and browser speech synthesis. It opens directly without registration, sign-in, passwords, or Firebase.

## Development

Requirements: Node.js 22+ and npm.

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Hand tracking and 3D

The site copies the SIMD and non-SIMD MediaPipe WASM runtime files from the installed `@mediapipe/tasks-vision` package into `public/mediapipe/wasm/` before local development and production builds. This keeps runtime paths same-origin and compatible with the `/jarvis-x/` GitHub Pages base path. The hand-landmarker model is fetched from Google's public MediaPipe model URL after camera permission and requires an internet connection. The app checks the HTTP response before initializing MediaPipe, reports the failure reason, and retries with the CPU delegate if GPU initialization fails. The browser requests camera access only after the user selects **Enable hand tracking**. Frames are processed locally and are not uploaded.

Move a hand cursor over the reactor and pinch to grab/rotate it. With two hands visible, moving them apart expands the assembly and moving them closer reassembles it. Drag or touch the reactor for manual 360-degree rotation without a camera. Camera permission requires localhost or HTTPS; pointer and touch remain available if camera, model, or WebGL access fails.

The reactor is an original procedural 3D demonstration model, not an engineering model or a claim about the downloadable JARVIS applications. The on-screen graph is illustrative demo data, not a sensor reading. This website does not control the computer, run an AI assistant, or claim any unverified capabilities of the desktop downloads.

## GitHub Pages deployment

The workflow in `.github/workflows/deploy.yml` builds the Vite app and deploys `dist` to GitHub Pages when commits are pushed to `main`.

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.
2. Push to `main` or manually run **Deploy to GitHub Pages** under Actions.
3. The project site URL is `https://lalaku-ui.github.io/jarvis-x/`. Add a `CNAME` file and configure DNS in Pages settings if using a custom domain; GitHub Pages provides HTTPS after DNS is verified.
4. Submit `https://lalaku-ui.github.io/jarvis-x/sitemap.xml` to Google Search Console and Yandex Webmaster. Verify ownership using their supported DNS or HTML verification methods.

The workflow uses the official GitHub Pages artifact deployment actions. For stricter supply-chain controls, pin third-party actions to reviewed full commit SHAs.

## Desktop downloads

Desktop downloads link directly to the `v1.0.0` GitHub Release assets. Their SHA-256 digests were compared with GitHub's published asset digests; the Windows file has a PE executable header, and the macOS file has a valid ZIP central directory. The publisher signatures have not been independently verified, and the installers were not executed.

## Browser and testing notes

The site uses WebGL 2, Pointer Events, `getUserMedia`, MediaPipe Tasks Vision, and the Web Speech API. WebGL rendering and responsive layout should be checked in Chrome, Edge, Firefox, Safari, Yandex Browser, and on mobile. Camera access, model fetching, and voice availability depend on browser permissions, network policy, operating system, and installed voices; those features are optional. The model host returned HTTP 403 from the development environment during implementation, so successful camera inference still requires verification on a network that can access Google's model host. This project does not claim every browser/device combination has been runtime-tested.

```sh
npm run typecheck
npm run build
npm audit
```

Google Search Console / Yandex Webmaster ownership verification is a deployment-specific step; search indexing is not guaranteed.
