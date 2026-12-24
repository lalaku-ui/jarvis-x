import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { User, Auth } from 'firebase/auth';
import type { ReactorProps } from './Reactor3D';
import ErrorBoundary from './ErrorBoundary';
import FogBackground from './FogBackground';

gsap.registerPlugin(ScrollTrigger);
const Reactor3D = lazy(() => import('./Reactor3D'));

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const authConfigured = Object.values(firebaseConfig).every(Boolean);
let firebaseAuthPromise: Promise<Auth | null> | null = null;
async function getFirebaseAuth() {
  if (!authConfigured) return null;
  firebaseAuthPromise ??= Promise.all([import('firebase/app'), import('firebase/auth')])
    .then(([appSdk, authSdk]) => {
      const app = appSdk.getApps()[0] ?? appSdk.initializeApp(firebaseConfig);
      return authSdk.getAuth(app);
    })
    .catch((error: unknown) => {
      firebaseAuthPromise = null;
      throw error;
    });
  return firebaseAuthPromise;
}

function Eye({ closed = false }: { closed?: boolean }) {
  const eyeRef = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, '');
  useEffect(() => {
    const move = (x: number, y: number) => {
      const bounds = eyeRef.current?.getBoundingClientRect();
      if (!bounds) return;
      const dx = (x - (bounds.left + bounds.width / 2)) / Math.max(bounds.width / 2, 1);
      const dy = (y - (bounds.top + bounds.height / 2)) / Math.max(bounds.height / 2, 1);
      eyeRef.current?.style.setProperty('--gaze-x', `${Math.max(-1, Math.min(1, dx)) * 8}px`);
      eyeRef.current?.style.setProperty('--gaze-y', `${Math.max(-1, Math.min(1, dy)) * 8}px`);
    };
    const onPointer = (event: PointerEvent) => move(event.clientX, event.clientY);
    const onGesture = (event: Event) => {
      const point = (event as CustomEvent<{ x: number; y: number }>).detail;
      move(point.x, point.y);
    };
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('jarvis-gesture', onGesture);
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('jarvis-gesture', onGesture);
    };
  }, []);
  return (
    <div ref={eyeRef} className={`robot-eye ${closed ? 'is-closed' : ''}`} role="img" aria-label="JARVIS mechanical optical sensor">
      <svg className="eye-assembly" viewBox="0 0 240 240" aria-hidden="true">
        <defs>
          <radialGradient id={`eye-glass-${id}`} cx="39%" cy="32%">
            <stop offset="0" stopColor="#efffff" stopOpacity=".95" />
            <stop offset=".12" stopColor="#69e9ff" stopOpacity=".9" />
            <stop offset=".35" stopColor="#117ab2" />
            <stop offset=".63" stopColor="#071e39" />
            <stop offset="1" stopColor="#02060d" />
          </radialGradient>
          <radialGradient id={`eye-core-${id}`}>
            <stop offset="0" stopColor="#e7ffff" />
            <stop offset=".12" stopColor="#41d9ff" />
            <stop offset=".4" stopColor="#066aa6" />
            <stop offset="1" stopColor="#041021" />
          </radialGradient>
          <linearGradient id={`eye-reflection-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#fff" stopOpacity=".7" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`eye-aperture-${id}`}><circle cx="120" cy="120" r="75" /></clipPath>
        </defs>
        <circle className="eye-backplate" cx="120" cy="120" r="114" />
        <circle className="eye-chassis" cx="120" cy="120" r="105" />
        <circle className="eye-gear-track" cx="120" cy="120" r="98" />
        <g className="eye-teeth">
          {Array.from({ length: 32 }, (_, index) => <rect key={index} x="117.5" y="12" width="5" height="9" rx="1" transform={`rotate(${index * 11.25} 120 120)`} />)}
        </g>
        <circle className="eye-ring-primary" cx="120" cy="120" r="88" />
        <circle className="eye-ring-secondary" cx="120" cy="120" r="80" />
        <circle className="eye-aperture-rim" cx="120" cy="120" r="75" />
        <g clipPath={`url(#eye-aperture-${id})`}>
          <circle className="eye-glass" cx="120" cy="120" r="74" fill={`url(#eye-glass-${id})`} />
          <g className="eye-iris" style={{ transform: 'translate(var(--gaze-x, 0px), var(--gaze-y, 0px))' }}>
            <circle className="eye-iris-well" cx="120" cy="120" r="59" />
            <g className="eye-iris-vanes">
              {Array.from({ length: 12 }, (_, index) => <path key={index} d="M120 69 Q133 78 143 96 Q139 112 120 119 Q129 92 120 69Z" transform={`rotate(${index * 30} 120 120)`} />)}
            </g>
            <circle className="eye-iris-outline" cx="120" cy="120" r="47" />
            <g className="eye-iris-fibers">
              {Array.from({ length: 48 }, (_, index) => <path key={index} d="M120 76 L120 96" transform={`rotate(${index * 7.5} 120 120)`} />)}
            </g>
            <circle className="eye-pupil-ring" cx="120" cy="120" r="31" />
            <circle className="eye-pupil" cx="120" cy="120" r="23" fill={`url(#eye-core-${id})`} />
            <circle className="eye-pupil-core" cx="120" cy="120" r="8" />
          </g>
          <path className="eye-reflection eye-reflection-large" d="M69 72 Q90 48 119 49 Q94 59 80 88Z" fill={`url(#eye-reflection-${id})`} />
          <ellipse className="eye-reflection eye-reflection-small" cx="157" cy="83" rx="5" ry="11" transform="rotate(35 157 83)" />
          <path className="eye-scanline" d="M45 119 H195" />
        </g>
        <circle className="eye-screw" cx="120" cy="27" r="2.5" />
        <circle className="eye-screw" cx="213" cy="120" r="2.5" />
        <circle className="eye-screw" cx="120" cy="213" r="2.5" />
        <circle className="eye-screw" cx="27" cy="120" r="2.5" />
        <path className="eye-lid eye-lid-top" d="M20 120 A100 100 0 0 1 220 120 L195 120 A75 75 0 0 0 45 120Z" />
        <path className="eye-lid eye-lid-bottom" d="M20 120 A100 100 0 0 0 220 120 L195 120 A75 75 0 0 1 45 120Z" />
      </svg>
      <div className="eye-caption">OPTICAL SENSOR <span>● TRACKING</span></div>
    </div>
  );
}

function Reactor(props: ReactorProps) {
  const [inView, setInView] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current || !('IntersectionObserver' in window)) {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, { rootMargin: '160px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={container} className="reactor-lazy-slot">
      {inView ? (
        <ErrorBoundary fallback={<div className="fallback-reactor" role="status">3D view unavailable. Use pointer or touch controls.</div>}>
          <Suspense fallback={<div className="fallback-reactor"><span /><span /><span /></div>}>
            <Reactor3D {...props} />
          </Suspense>
        </ErrorBoundary>
      ) : <div className="fallback-reactor"><span /><span /><span /></div>}
    </div>
  );
}

function speakWelcome() {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const greeting = new SpeechSynthesisUtterance('Добро пожаловать, сэр.');
  greeting.lang = 'ru-RU';
  greeting.rate = 0.9;
  const russianVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('ru'));
  if (russianVoice) greeting.voice = russianVoice;
  window.speechSynthesis.speak(greeting);
}

function beginFogTransition() {
  window.dispatchEvent(new CustomEvent('jarvis-transition', { detail: { active: true } }));
}

function endFogTransition() {
  window.dispatchEvent(new CustomEvent('jarvis-transition', { detail: { active: false } }));
}

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [isSignup, setIsSignup] = useState(true);
  const [message, setMessage] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!authConfigured);
  const [authBusy, setAuthBusy] = useState(false);
  const [navigationBusy, setNavigationBusy] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [exploded, setExploded] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [handStatus, setHandStatus] = useState('CAMERA OFF');
  const [isDragging, setIsDragging] = useState(false);
  const [credentialFocused, setCredentialFocused] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const landmarkerRef = useRef<import('@mediapipe/tasks-vision').HandLandmarker | null>(null);
  const animationRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const trackingOnCpuRef = useRef(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const gestureCursorRef = useRef<HTMLDivElement>(null);
  const handSeenRef = useRef(false);
  const handsRef = useRef({ x: 0.5, y: 0.5, pinching: false, spread: 0, neutralSpread: 0, expanded: false });

  const goDashboard = useCallback(() => {
    const dashboard = document.getElementById('dashboard');
    if (!dashboard) {
      setMessage('The dashboard section could not be found. Reload the page and try again.');
      return;
    }
    setNavigationBusy(true);
    beginFogTransition();
    try {
      gsap.killTweensOf(dashboard);
      gsap.set(dashboard, { autoAlpha: 1, y: 0, scale: 1 });
      ScrollTrigger.refresh();
      gsap.fromTo(dashboard, { scale: 0.985 }, {
        scale: 1,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'scale',
      });
    } catch (error) {
      console.error('Dashboard transition animation failed.', error);
      dashboard.style.opacity = '1';
      dashboard.style.visibility = 'visible';
      dashboard.style.transform = 'none';
    }
    window.setTimeout(() => dashboard.scrollIntoView({ behavior: 'smooth', block: 'start' }), 260);
    window.setTimeout(() => {
      setNavigationBusy(false);
      endFogTransition();
      try {
        ScrollTrigger.refresh();
      } catch (error) {
        console.error('Dashboard scroll position could not be refreshed.', error);
      }
    }, 900);
    window.setTimeout(speakWelcome, 500);
  }, []);

  useEffect(() => {
    if (!authConfigured) return undefined;
    let unsubscribe: (() => void) | undefined;
    let disposed = false;
    void getFirebaseAuth().then(async (auth) => {
      if (disposed) return;
      if (!auth) {
        setAuthReady(true);
        return;
      }
      const authSdk = await import('firebase/auth');
      await authSdk.setPersistence(auth, authSdk.browserLocalPersistence);
      if (!disposed) unsubscribe = auth.onAuthStateChanged((nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
      });
    }).catch((error: unknown) => {
      if (disposed) return;
      setMessage(error instanceof Error ? error.message : 'Authentication could not initialize.');
      setAuthReady(true);
    });
    return () => { disposed = true; unsubscribe?.(); };
  }, []);

  useEffect(() => {
    const context = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('.reveal');
      sections.forEach((section) => {
        const opening = section.classList.contains('auth-panel');
        gsap.fromTo(section, { autoAlpha: 0.35, y: 30 }, {
          autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out',
          clearProps: 'opacity,visibility,transform',
          scrollTrigger: { trigger: section, start: 'top 92%', once: true, invalidateOnRefresh: true },
        });
        if (opening) {
          gsap.fromTo(section, { clipPath: 'inset(0 0 88% 0)', scale: 0.985 }, {
            clipPath: 'inset(0 0 0% 0)',
            scale: 1,
            duration: 1.15,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 90%', once: true },
          });
          gsap.fromTo(section.querySelectorAll('.auth-form label, .google-button, .divider, .auth-submit, .auth-toggle, .demo-link'),
            { autoAlpha: 0, y: 9 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.46,
              stagger: 0.065,
              delay: 0.32,
              ease: 'power2.out',
              clearProps: 'opacity,visibility,transform',
              scrollTrigger: { trigger: section, start: 'top 90%', once: true },
            },
          );
        }
      });
      ScrollTrigger.create({
        trigger: '#reactor',
        start: 'top 70%',
        end: 'bottom 38%',
        onEnter: () => setExploded(true),
        onLeaveBack: () => setExploded(false),
        onLeave: () => setExploded(false),
        onEnterBack: () => setExploded(true),
      });
    });
    const refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(refreshFrame);
      context.revert();
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const entrance = gsap.fromTo('.signed-in', { autoAlpha: 0, y: 12 }, {
      autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'opacity,visibility,transform',
    });
    return () => { entrance.kill(); };
  }, [user]);

  useEffect(() => {
    if (!cameraOn) return undefined;
    let stopped = false;
    const run = async () => {
      try {
        trackingOnCpuRef.current = false;
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (stopped || !videoRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          return;
        }
        setHandStatus('LOADING LOCAL HAND TRACKING MODEL');
        videoRef.current.srcObject = streamRef.current;
        await videoRef.current.play();
        if (stopped) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          return;
        }
        const visionSdk = await import('@mediapipe/tasks-vision');
        const vision = await visionSdk.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm',
        );
        const handOptions = {
          runningMode: 'VIDEO' as const,
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minTrackingConfidence: 0.55,
        };
        try {
          landmarkerRef.current = await visionSdk.HandLandmarker.createFromOptions(vision, {
            ...handOptions,
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
              delegate: 'GPU',
            },
          });
        } catch (error) {
          console.info('MediaPipe GPU delegate unavailable; falling back to CPU processing.', error);
          trackingOnCpuRef.current = true;
          landmarkerRef.current = await visionSdk.HandLandmarker.createFromOptions(vision, {
            ...handOptions,
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
              delegate: 'CPU',
            },
          });
          setHandStatus('CPU TRACKING · REDUCED PERFORMANCE');
        }
        if (stopped) {
          landmarkerRef.current.close();
          landmarkerRef.current = null;
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          return;
        }
        let lastFrameAt = 0;
        const detect = (frameAt: number) => {
          if (stopped || !videoRef.current || !landmarkerRef.current) return;
          if (frameAt - lastFrameAt < 33) {
            animationRef.current = requestAnimationFrame(detect);
            return;
          }
          lastFrameAt = frameAt;
          try {
            const result = landmarkerRef.current.detectForVideo(videoRef.current, frameAt);
            const hands = result.landmarks;
            if (hands.length) {
              const first = hands[0];
              const index = first[8];
              const thumb = first[4];
              const pinching = Math.hypot(index.x - thumb.x, index.y - thumb.y) < 0.055;
              const rawPoint = { x: (1 - index.x) * window.innerWidth, y: index.y * window.innerHeight };
              if (!handSeenRef.current) {
                handsRef.current.x = rawPoint.x;
                handsRef.current.y = rawPoint.y;
                handSeenRef.current = true;
              } else {
                handsRef.current.x += (rawPoint.x - handsRef.current.x) * 0.24;
                handsRef.current.y += (rawPoint.y - handsRef.current.y) * 0.24;
              }
              const point = { x: handsRef.current.x, y: handsRef.current.y };
              const wasPinching = handsRef.current.pinching;
              handsRef.current.pinching = pinching;
              if (hands.length > 1) {
                const second = hands[1];
                const distance = Math.hypot(first[9].x - second[9].x, first[9].y - second[9].y);
                if (handsRef.current.neutralSpread === 0) handsRef.current.neutralSpread = distance;
                const spreadFromStart = distance - handsRef.current.neutralSpread;
                if (spreadFromStart > 0.16) handsRef.current.expanded = true;
                if (spreadFromStart < 0.08) handsRef.current.expanded = false;
                setExploded(handsRef.current.expanded);
                const status = handsRef.current.expanded ? 'TWO-HAND EXPANSION' : 'TWO HANDS · TRACKING';
                setHandStatus(trackingOnCpuRef.current ? `${status} · CPU` : status);
              } else {
                handsRef.current.neutralSpread = 0;
                handsRef.current.expanded = false;
                handSeenRef.current = false;
                setExploded(false);
                const status = pinching ? 'PINCH · GRAB' : 'HAND TRACKING';
                setHandStatus(trackingOnCpuRef.current ? `${status} · CPU` : status);
              }
              for (const cursor of [cursorRef.current, gestureCursorRef.current]) {
                if (cursor) {
                  cursor.style.left = `${point.x}px`;
                  cursor.style.top = `${point.y}px`;
                  cursor.style.opacity = '1';
                }
              }
              window.dispatchEvent(new CustomEvent('jarvis-gesture', { detail: { ...point, pinching } }));
              if (pinching !== wasPinching) {
                setIsDragging(pinching);
                if (pinching) {
                  const target = document.elementFromPoint(point.x, point.y)?.closest('button, a');
                  target?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                }
              }
            } else {
              if (cursorRef.current) cursorRef.current.style.opacity = '0';
              if (gestureCursorRef.current) gestureCursorRef.current.style.opacity = '0';
              window.dispatchEvent(new CustomEvent('jarvis-gesture', { detail: { x: 0, y: 0, pinching: false } }));
              if (handsRef.current.pinching) setIsDragging(false);
              handsRef.current.pinching = false;
              handsRef.current.neutralSpread = 0;
              handsRef.current.expanded = false;
              setExploded(false);
              setHandStatus(trackingOnCpuRef.current ? 'SHOW YOUR HAND · CPU MODE' : 'SHOW YOUR HAND');
            }
          } catch (error) {
            console.error('Local hand tracking frame failed.', error);
            setCameraError('Hand tracking stopped unexpectedly. Turn it off and try again; mouse and touch still work.');
            setCameraOn(false);
            return;
          }
          animationRef.current = requestAnimationFrame(detect);
        };
        setHandStatus(trackingOnCpuRef.current ? 'SHOW YOUR HAND · CPU MODE' : 'SHOW YOUR HAND');
        animationRef.current = requestAnimationFrame(detect);
      } catch (error) {
        let detail = error instanceof Error ? error.message : 'Camera and local hand tracking could not start.';
        if (error instanceof DOMException) {
          if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            detail = 'Camera permission was denied. Allow camera access for this site in browser settings, then try again.';
          } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            detail = 'No camera was found. Connect a camera or continue with mouse and touch controls.';
          } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            detail = 'The camera is busy or unavailable. Close other apps using it and try again.';
          }
        } else if (error instanceof TypeError && !navigator.mediaDevices?.getUserMedia) {
          detail = 'Camera access requires HTTPS and a browser that supports getUserMedia. Mouse and touch controls remain available.';
        } else {
          detail = `Hand tracking could not initialize: ${detail}. Check your connection to the model CDN and try again.`;
        }
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setCameraError(detail);
        setCameraOn(false);
      }
    };
    void run();
    return () => {
      stopped = true;
      cancelAnimationFrame(animationRef.current);
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [cameraOn]);

  useEffect(() => {
    const trackMouse = (event: MouseEvent) => {
      if (cameraOn) return;
      if (cursorRef.current) {
        cursorRef.current.style.left = `${event.clientX}px`;
        cursorRef.current.style.top = `${event.clientY}px`;
        cursorRef.current.style.opacity = '1';
      }
    };
    window.addEventListener('mousemove', trackMouse);
    return () => window.removeEventListener('mousemove', trackMouse);
  }, [cameraOn]);

  const handleAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setAuthBusy(true);
    try {
      if (!authReady) throw new Error('Authentication is still initializing. Please try again in a moment.');
      const auth = await getFirebaseAuth();
      if (!auth) {
        setMessage('Secure sign-in is not configured yet. Add Firebase settings using .env.example; the public demo remains available below.');
        return;
      }
      if (isSignup) {
        if (!nickname.trim()) throw new Error('Choose a nickname to continue.');
        const authSdk = await import('firebase/auth');
        const credential = await authSdk.createUserWithEmailAndPassword(auth, email, password);
        setUser(credential.user);
        goDashboard();
        try {
          await authSdk.updateProfile(credential.user, { displayName: nickname.trim() });
          setUser(credential.user);
          setMessage('');
        } catch (error) {
          setMessage(error instanceof Error ? error.message : 'Account created, but the nickname could not be saved.');
        }
      } else {
        const authSdk = await import('firebase/auth');
        const credential = await authSdk.signInWithEmailAndPassword(auth, email, password);
        setUser(credential.user);
        goDashboard();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const googleLogin = async () => {
    setMessage('');
    setAuthBusy(true);
    try {
      if (!authReady) throw new Error('Authentication is still initializing. Please try again in a moment.');
      const auth = await getFirebaseAuth();
      if (!auth) {
        setMessage('Google sign-in is not configured. Add Firebase settings and enable Google Authentication to continue.');
        return;
      }
      const authSdk = await import('firebase/auth');
      const credential = await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
      setUser(credential.user);
      goDashboard();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const toggleCamera = () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Mouse and touch controls still work.');
      return;
    }
    setCameraError('');
    if (cameraOn) {
      setHandStatus('CAMERA OFF');
      setCameraOn(false);
    } else {
      setHandStatus('REQUESTING CAMERA ACCESS');
      setCameraOn(true);
    }
  };

  const signOut = async () => {
    try {
      const auth = await getFirebaseAuth();
      if (auth) {
        const authSdk = await import('firebase/auth');
        await authSdk.signOut(auth);
      }
      setUser(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign-out failed. Please try again.');
    }
  };

  return (
    <main>
      <div className="fog-layer" style={{ '--fog-texture': `url("${import.meta.env.BASE_URL}fog-texture.svg")` } as React.CSSProperties} aria-hidden="true" />
      <FogBackground />
      <div className="noise-layer" aria-hidden="true" />
      <div ref={cursorRef} className="custom-cursor" aria-hidden="true">
        <span />
      </div>
      {cameraOn && <div ref={gestureCursorRef} className="gesture-cursor" aria-hidden="true"><span /></div>}
      <video ref={videoRef} className="camera-preview" muted playsInline />
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="JARVIS X home">J<span>X</span></a>
        <nav aria-label="Main navigation">
          <a href="#interface">INTERFACE</a><a href="#reactor">REACTOR</a><a href="#download">DOWNLOAD</a>
        </nav>
        <div className="top-status"><span className="status-light" /> SYSTEM ONLINE</div>
      </header>

      <section className="hero section-shell" id="home">
        <div className="hero-copy reveal">
          <div className="eyebrow"><span className="eyebrow-line" /> PERSONAL INTERFACE <span className="eyebrow-index">NO. 01 / 04</span></div>
          <h1>Meet your<br /><span>next interface.</span></h1>
          <p className="hero-description">A more personal way to explore. An interface built around curiosity, interaction, and the details in between.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#interface">INITIALIZE INTERFACE <span>↗</span></a>
            <a className="text-link" href="#reactor">EXPLORE THE REACTOR <span>↓</span></a>
          </div>
          <div className="hero-footnote"><span>01</span> AN INTERACTIVE WEB EXPERIENCE <i /> BUILT FOR THE CURIOUS</div>
        </div>

        <div className="hero-art reveal" aria-label="JARVIS X optical sensor illustration">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
          <div className="hero-eye"><Eye closed={credentialFocused} /></div>
          <div className="hero-coordinate coord-top">OPTICAL SYSTEM <b>ACTIVE</b></div>
          <div className="hero-coordinate coord-bottom">42° 21' 18.2"N<br />71° 03' 27.8"W</div>
          <div className="hero-vertical">JX · PROTOTYPE 01</div>
        </div>

        <div className="auth-panel reveal" id="interface">
          <div className="panel-heading">
            <div><span className="tiny-label">IDENTITY ACCESS</span><h2>{user ? `Welcome, ${user.displayName || 'operator'}.` : 'Your interface.'}</h2></div>
            <div className="panel-orb">JX</div>
          </div>
          {!user ? (
            <>
              <p className="panel-subtitle">Sign in to personalize your experience.</p>
              <button className="google-button" type="button" onClick={() => void googleLogin()} disabled={authBusy || !authReady} aria-busy={authBusy}><GoogleMark /> {authBusy ? 'Connecting securely…' : !authReady ? 'Initializing secure sign-in…' : 'Continue with Google'}</button>
              <div className="divider"><span /> OR WITH EMAIL <span /></div>
              <form
                onSubmit={(event) => void handleAuth(event)}
                className="auth-form"
                onFocusCapture={() => setCredentialFocused(true)}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    window.setTimeout(() => setCredentialFocused(false), 100);
                  }
                }}
              >
                {isSignup && <label>YOUR NICKNAME<input autoComplete="nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="How should I address you?" maxLength={40} required /></label>}
                <label>EMAIL ADDRESS<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
                <label>ACCOUNT PASSWORD<input type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? 'At least 6 characters' : 'Your password'} minLength={6} required /></label>
                <button className="button button-primary auth-submit" type="submit" disabled={authBusy || !authReady} aria-busy={authBusy}>{authBusy ? <><span className="loading-spinner" /> CONNECTING…</> : !authReady ? 'INITIALIZING…' : isSignup ? 'CREATE ACCOUNT' : 'SIGN IN'} {!authBusy && <span>→</span>}</button>
              </form>
              <p className="auth-toggle">{isSignup ? 'Already have an account?' : 'New to JARVIS X?'} <button type="button" onClick={() => { setIsSignup(!isSignup); setMessage(''); setCredentialFocused(false); }}>{isSignup ? 'Sign in' : 'Create an account'}</button></p>
              <button className="demo-link" type="button" onClick={goDashboard} disabled={navigationBusy}>{navigationBusy ? 'OPENING INTERFACE…' : 'EXPLORE THE PUBLIC DEMO'} <span>{navigationBusy ? <span className="loading-spinner" /> : '↗'}</span></button>
              {!authConfigured && <div className="config-note">AUTH SETUP REQUIRED FOR ACCOUNT ACCESS</div>}
            </>
          ) : (
            <div className="signed-in">
              <p className="panel-subtitle">{user.email}</p>
              <button className="button button-primary auth-submit" type="button" onClick={goDashboard} disabled={navigationBusy} aria-busy={navigationBusy}>{navigationBusy ? <><span className="loading-spinner" /> OPENING…</> : <>ENTER INTERFACE <span>→</span></>}</button>
              <button className="text-link" onClick={() => void signOut()}>SIGN OUT</button>
            </div>
          )}
          {message && <p className="feedback" role="alert">{message}</p>}
          {navigationBusy && <p className="transition-status" role="status"><span className="loading-spinner" /> OPENING THE SYSTEM DASHBOARD…</p>}
        </div>
        <div className="hero-index">FIG. 001 <span>JARVIS X / INTERFACE</span></div>
      </section>

      <section className="dashboard section-shell reveal" id="dashboard">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-line" /> SYSTEM OVERVIEW <span className="eyebrow-index">02 / 04</span></div><h2>A little more<br /><span>in your hands.</span></h2></div>
          <p>Explore a responsive 3D arc reactor. Rotate it by hand, expand its layers, or take a closer look on any screen.</p>
        </div>
        <div className="dashboard-layout">
          <aside className="data-rail">
            <div className="data-block"><span className="tiny-label">INTERFACE STATUS</span><strong><i className="status-light" /> ALL SYSTEMS READY</strong><small>PUBLIC DEMO MODE</small></div>
            <div className="data-block"><span className="tiny-label">INPUT SOURCE</span><strong>{cameraOn ? handStatus : 'POINTER / TOUCH'}</strong><small>{cameraOn ? 'CAMERA PROCESSED LOCALLY' : 'NO CAMERA REQUIRED'}</small></div>
            <div className="data-block graph-block"><span className="tiny-label">REACTOR OUTPUT</span><div className="graph-value">92.8<small>%</small></div><svg viewBox="0 0 180 54" role="img" aria-label="Decorative reactor output graph"><path d="M0 43 18 35 31 39 47 18 62 31 78 12 92 27 107 23 122 37 137 19 153 25 166 8 180 12" /></svg><small>LIVE VISUALIZATION · DEMO DATA</small></div>
          </aside>
          <div className="reactor-stage">
            <div className="stage-label"><span>ARC REACTOR / MODEL 01</span><span>INTERACTIVE 3D</span></div>
            <Reactor exploded={exploded} dragging={isDragging} onPointerDown={() => setIsDragging(true)} onPointerUp={() => setIsDragging(false)} />
            <div className="stage-baseline"><span>ROTATION ENABLED</span><span>DRAG · PINCH · TOUCH</span></div>
          </div>
          <aside className="control-rail">
            <Eye />
            <button className={`camera-button ${cameraOn ? 'active' : ''}`} type="button" onClick={toggleCamera}>
              <span className="camera-icon">{cameraOn ? '◉' : '◎'}</span>{cameraOn ? 'DISABLE CAMERA' : 'ENABLE HAND TRACKING'}<span className="camera-arrow">→</span>
            </button>
            <p className="privacy-note">Camera access is optional. Hand tracking runs in your browser; video is not uploaded.</p>
            <button className="sound-button" type="button" onClick={speakWelcome}>▶ &nbsp; PLAY SYSTEM GREETING</button>
            {cameraOn && <button className="camera-disable" onClick={() => setCameraOn(false)}>TURN CAMERA OFF</button>}
            {cameraError && <p className="feedback camera-feedback" role="alert">{cameraError}</p>}
          </aside>
        </div>
        <div className="dashboard-footer"><span><i className="status-light" /> {cameraOn ? handStatus : user ? `AUTHENTICATED · ${user.displayName || user.email}` : 'DEMO SESSION · PUBLIC ACCESS'}</span><span>VERIFIED FEATURES: 3D VIEW · HAND TRACKING · SPEECH</span></div>
      </section>

      <section className="reactor-section section-shell reveal" id="reactor">
        <div className="reactor-title">
          <div className="eyebrow"><span className="eyebrow-line" /> ASSEMBLY / 001 <span className="eyebrow-index">03 / 04</span></div>
          <h2>Made to be<br /><span>taken apart.</span></h2>
          <p>Every layer has its own orbit. Pull the assembly open and inspect it from every angle.</p>
          <button className={`button ${exploded ? 'button-active' : 'button-primary'}`} onClick={() => setExploded(!exploded)}>
            {exploded ? 'REASSEMBLE REACTOR' : 'EXPLODE THE ASSEMBLY'} <span>{exploded ? '↻' : '↗'}</span>
          </button>
          <div className="gesture-hint"><span className="gesture-symbol">⌁</span> TWO HANDS APART TO EXPAND<br />BRING THEM TOGETHER TO REASSEMBLE</div>
        </div>
        <div className="large-reactor">
          <Reactor exploded={exploded} dragging={isDragging} onPointerDown={() => setIsDragging(true)} onPointerUp={() => setIsDragging(false)} />
          <div className="reactor-callout callout-a"><span>01 /</span> OUTER CONTAINMENT RING</div>
          <div className="reactor-callout callout-b"><span>02 /</span> PHOTONIC CORE</div>
          <div className="reactor-callout callout-c"><span>03 /</span> MAGNETIC ASSEMBLY</div>
          <div className="large-reactor-label">ARC REACTOR / DIGITAL TWIN<br />DRAG TO INSPECT · 360° VIEW</div>
        </div>
      </section>

      <section className="download-section section-shell reveal" id="download">
        <div className="download-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> TAKE IT WITH YOU <span className="eyebrow-index">04 / 04</span></div><h2>The next move<br /><span>is yours.</span></h2></div><p>JARVIS X for your desktop.<br />Native application downloads will appear here when verified builds are supplied.</p></div>
        <div className="download-grid">
          <DownloadCard
            system="WINDOWS"
            name="Windows"
            icon={<WindowsMark />}
            filename="Jarvis_Windows.exe"
            href="https://github.com/lalaku-ui/jarvis-x/releases/download/v1.0.0/Jarvis_Windows.exe"
            sha256="08b1de8459488a329bf9773199060525d880747776a72e9e7ef91a80cbcaec73"
          />
          <DownloadCard
            system="MACOS"
            name="macOS"
            icon={<AppleMark />}
            filename="Jarvis_Mac.zip"
            href="https://github.com/lalaku-ui/jarvis-x/releases/download/v1.0.0/Jarvis_Mac.zip"
            sha256="f159de92bd08d23d3878b14833e92922667d53706d514b0f013fde1341d70e7d"
          />
        </div>
        <footer className="footer"><a className="wordmark" href="#home">J<span>X</span></a><span>DESIGNED FOR THE CURIOUS.</span><span>© 2026 JARVIS X</span><a href="#home">BACK TO TOP ↑</a></footer>
      </section>
    </main>
  );
}

function DownloadCard({ system, name, icon, filename, href, sha256 }: {
  system: string;
  name: string;
  icon: React.ReactNode;
  filename: string;
  href: string;
  sha256: string;
}) {
  return (
    <article className="download-card">
      <div className="download-top"><span>{system} / DESKTOP</span><span className="download-state">RELEASE 1.0.0</span></div>
      <div className="download-icon">{icon}</div>
      <h3>{name}</h3>
      <p>Download the JARVIS X desktop release for {name}. File integrity was checked against the GitHub Release SHA-256 digest.</p>
      <a className="download-button" href={href} download>
        DOWNLOAD FOR {system} <span>↗</span>
      </a>
      <div className="download-file"><span>RELEASE ASSET</span><span>{filename}</span></div>
      <details className="integrity-details">
        <summary>SHA-256 VERIFIED · SIGNATURE NOT VERIFIED</summary>
        <code>{sha256}</code>
      </details>
    </article>
  );
}

function GoogleMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.35 12.21c0-.68-.06-1.34-.18-1.97H12v3.73h5.24a4.48 4.48 0 0 1-1.95 2.94v2.41h3.16c1.85-1.7 2.9-4.2 2.9-7.11Z" /><path fill="#34A853" d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.16-2.41c-.87.58-1.98.93-3.29.93-2.53 0-4.67-1.71-5.43-4.01H3.31v2.49A9.75 9.75 0 0 0 12 21.75Z" /><path fill="#FBBC05" d="M6.57 13.9a5.86 5.86 0 0 1 0-3.78V7.63H3.31a9.75 9.75 0 0 0 0 8.75l3.26-2.48Z" /><path fill="#EA4335" d="M12 6.1c1.43 0 2.71.49 3.72 1.46l2.79-2.79A9.33 9.33 0 0 0 12 1.25a9.75 9.75 0 0 0-8.69 5.38l3.26 2.49C7.33 7.8 9.47 6.1 12 6.1Z" /></svg>;
}

function WindowsMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M4 9.2 20.2 7v15H4V9.2Zm18.3-2.5L44 4v18H22.3V6.7ZM4 24h16.2v15L4 36.8V24Zm18.3 0H44v18l-21.7-3.1V24Z" /></svg>;
}

function AppleMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M33.2 25.7c0-4.3 3.5-6.4 3.7-6.5-2-2.9-5.1-3.3-6.2-3.4-2.6-.3-5.1 1.6-6.4 1.6s-3.3-1.6-5.5-1.5c-2.8 0-5.4 1.7-6.8 4.2-2.9 5-.8 12.4 2 16.5 1.4 2 3 4.2 5.2 4.1 2.1-.1 2.9-1.3 5.5-1.3s3.3 1.3 5.5 1.2c2.3 0 3.7-2 5.1-4.1a18 18 0 0 0 2.3-4.8c-.1 0-4.4-1.7-4.4-6Zm-4.2-12.6c1.2-1.5 2-3.5 1.8-5.5-1.7.1-3.8 1.2-5 2.7-1.1 1.3-2.1 3.4-1.8 5.3 1.9.2 3.8-.9 5-2.5Z" /></svg>;
}

export default App;
