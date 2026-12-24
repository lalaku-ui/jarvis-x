import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ReactorProps } from './Reactor3D';
import ErrorBoundary from './ErrorBoundary';
import FogBackground from './FogBackground';

gsap.registerPlugin(ScrollTrigger);
const Reactor3D = lazy(() => import('./Reactor3D'));
const handLandmarkerModel = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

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
      const point = (event as CustomEvent<{ x: number; y: number; hands?: number }>).detail;
      if (point.hands === 0) return;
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
  const [navigationBusy, setNavigationBusy] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [exploded, setExploded] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [handStatus, setHandStatus] = useState('CAMERA OFF');
  const [isDragging, setIsDragging] = useState(false);
  const [navigationError, setNavigationError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const landmarkerRef = useRef<import('@mediapipe/tasks-vision').HandLandmarker | null>(null);
  const animationRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const trackingOnCpuRef = useRef(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const gestureCursorRef = useRef<HTMLDivElement>(null);
  const handSeenRef = useRef(false);
  const handStatusRef = useRef('CAMERA OFF');
  const handsRef = useRef({
    x: 0.5,
    y: 0.5,
    pinching: false,
    neutralSpread: 0,
    expanded: false,
  });

  const goDashboard = useCallback(() => {
    const dashboard = document.getElementById('dashboard');
    if (!dashboard) {
      const error = new Error('The dashboard section could not be found.');
      console.error(error.message, error);
      setNavigationError('The dashboard could not be opened. Reload the page and try again.');
      return;
    }
    setNavigationError('');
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
    const context = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('.reveal');
      sections.forEach((section) => {
        gsap.fromTo(section, { autoAlpha: 0.35, y: 30 }, {
          autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out',
          clearProps: 'opacity,visibility,transform',
          scrollTrigger: { trigger: section, start: 'top 92%', once: true, invalidateOnRefresh: true },
        });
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
    if (!cameraOn) return undefined;
    let stopped = false;
    const modelRequest = new AbortController();
    const run = async () => {
      try {
        trackingOnCpuRef.current = false;
        handSeenRef.current = false;
        setHandStatus('LOADING HAND TRACKING MODEL');
        const visionSdk = await import('@mediapipe/tasks-vision');
        const vision = await visionSdk.FilesetResolver.forVisionTasks(
          new URL(`${import.meta.env.BASE_URL}mediapipe/wasm/`, window.location.href).toString(),
        );
        handStatusRef.current = 'DOWNLOADING HAND TRACKING MODEL';
        setHandStatus(handStatusRef.current);
        const modelResponse = await fetch(handLandmarkerModel, {
          mode: 'cors',
          signal: modelRequest.signal,
        });
        if (!modelResponse.ok) {
          throw new Error(`Hand model request failed with HTTP ${modelResponse.status}.`);
        }
        const modelBytes = new Uint8Array(await modelResponse.arrayBuffer());
        if (modelBytes.byteLength < 1024) {
          throw new Error(`Hand model response is unexpectedly small (${modelBytes.byteLength} bytes).`);
        }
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
              modelAssetBuffer: new Uint8Array(modelBytes),
              delegate: 'GPU',
            },
          });
        } catch (error) {
          if (stopped) return;
          console.warn('MediaPipe GPU delegate initialization failed; retrying with CPU.', error);
          trackingOnCpuRef.current = true;
          landmarkerRef.current = await visionSdk.HandLandmarker.createFromOptions(vision, {
            ...handOptions,
            baseOptions: {
              modelAssetBuffer: new Uint8Array(modelBytes),
              delegate: 'CPU',
            },
          });
        }
        if (stopped) {
          landmarkerRef.current?.close();
          landmarkerRef.current = null;
          return;
        }
        let lastVideoTime = -1;
        let lastTimestamp = 0;
        let lastSpreadChange = 0;
        const reportStatus = (status: string) => {
          const next = trackingOnCpuRef.current ? `${status} · CPU` : status;
          if (handStatusRef.current !== next) {
            handStatusRef.current = next;
            setHandStatus(next);
          }
        };
        const detect = (frameAt: number) => {
          if (stopped || !videoRef.current || !landmarkerRef.current) return;
          if (videoRef.current.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
              videoRef.current.currentTime === lastVideoTime) {
            animationRef.current = requestAnimationFrame(detect);
            return;
          }
          lastVideoTime = videoRef.current.currentTime;
          try {
            const timestamp = Math.max(frameAt, lastTimestamp + 1);
            lastTimestamp = timestamp;
            const result = landmarkerRef.current.detectForVideo(videoRef.current, timestamp);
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
              let spread = 0;
              if (hands.length > 1) {
                const second = hands[1];
                spread = Math.hypot(first[9].x - second[9].x, first[9].y - second[9].y);
                if (handsRef.current.neutralSpread === 0) handsRef.current.neutralSpread = spread;
                const spreadFromStart = spread - handsRef.current.neutralSpread;
                const wasExpanded = handsRef.current.expanded;
                if (spreadFromStart > 0.12) handsRef.current.expanded = true;
                if (spreadFromStart < 0.055) handsRef.current.expanded = false;
                if (handsRef.current.expanded !== wasExpanded) {
                  setExploded(handsRef.current.expanded);
                }
                if (frameAt - lastSpreadChange > 80) {
                  lastSpreadChange = frameAt;
                  reportStatus(handsRef.current.expanded ? 'TWO-HAND EXPANSION' : 'TWO HANDS · TRACKING');
                }
              } else {
                handsRef.current.neutralSpread = 0;
                if (handsRef.current.expanded) setExploded(false);
                handsRef.current.expanded = false;
                reportStatus(pinching ? 'PINCH · GRAB' : 'HAND TRACKING');
              }
              for (const cursor of [cursorRef.current, gestureCursorRef.current]) {
                if (cursor) {
                  cursor.style.left = `${point.x}px`;
                  cursor.style.top = `${point.y}px`;
                  cursor.style.opacity = '1';
                }
              }
              window.dispatchEvent(new CustomEvent('jarvis-gesture', {
                detail: { ...point, pinching, hands: hands.length, spread },
              }));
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
              window.dispatchEvent(new CustomEvent('jarvis-gesture', { detail: { x: 0, y: 0, pinching: false, hands: 0 } }));
              if (handsRef.current.pinching) setIsDragging(false);
              handsRef.current.pinching = false;
              handsRef.current.neutralSpread = 0;
              if (handsRef.current.expanded) setExploded(false);
              handsRef.current.expanded = false;
              handSeenRef.current = false;
              reportStatus('SHOW YOUR HAND');
            }
          } catch (error) {
            if (stopped) return;
            console.error('Local hand tracking frame failed.', error);
            const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
            setCameraError(`Hand tracking failed while processing a camera frame (${reason}). Turn the camera off and retry.`);
            setCameraOn(false);
            return;
          }
          animationRef.current = requestAnimationFrame(detect);
        };
        reportStatus('SHOW YOUR HAND');
        animationRef.current = requestAnimationFrame(detect);
      } catch (error) {
        if (stopped) return;
        const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
        let detail = `Hand tracking initialization failed (${reason}). Check network access to the MediaPipe model and retry.`;
        if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')) {
          detail = 'Camera permission was denied. Allow camera access for this site in browser settings, then retry.';
        } else if (error instanceof DOMException && (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError')) {
          detail = 'No camera was found. Connect a camera or continue with pointer and touch controls.';
        } else if (error instanceof DOMException && (error.name === 'NotReadableError' || error.name === 'TrackStartError')) {
          detail = 'The camera is busy or unavailable. Close other apps using it and retry.';
        } else if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          detail = 'Camera access requires HTTPS and a browser that supports getUserMedia. Pointer and touch controls remain available.';
        }
        landmarkerRef.current?.close();
        landmarkerRef.current = null;
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setCameraError(detail);
        setCameraOn(false);
        handStatusRef.current = 'CAMERA OFF';
        setHandStatus('CAMERA OFF');
        setCameraBusy(false);
      }
    };
    void run();
    return () => {
      stopped = true;
      modelRequest.abort();
      cancelAnimationFrame(animationRef.current);
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraOn]);

  useEffect(() => {
    if (cameraOn && cursorRef.current) cursorRef.current.style.opacity = '0';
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

  const toggleCamera = async () => {
    if (cameraOn) {
      setHandStatus('CAMERA OFF');
      setCameraOn(false);
      return;
    }
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Mouse and touch controls still work.');
      return;
    }
    if (!window.isSecureContext) {
      setCameraError('Camera access requires HTTPS or localhost. Pointer and touch controls remain available.');
      return;
    }
    setCameraBusy(true);
    handStatusRef.current = 'REQUESTING CAMERA ACCESS';
    setHandStatus('REQUESTING CAMERA ACCESS');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (!videoRef.current) throw new Error('Camera preview element is unavailable.');
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraBusy(false);
      handStatusRef.current = 'LOADING HAND TRACKING MODEL';
      setHandStatus('LOADING HAND TRACKING MODEL');
      setCameraOn(true);
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      let detail = `Camera could not start (${reason}). Check camera permission and try again.`;
      if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')) {
        detail = 'Camera permission was denied. Allow camera access for this site in browser settings, then retry.';
      } else if (error instanceof DOMException && (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError')) {
        detail = 'No camera was found. Connect a camera or continue with pointer and touch controls.';
      } else if (error instanceof DOMException && (error.name === 'NotReadableError' || error.name === 'TrackStartError')) {
        detail = 'The camera is busy or unavailable. Close other apps using it and retry.';
      }
      setCameraError(detail);
      setCameraBusy(false);
      handStatusRef.current = 'CAMERA OFF';
      setHandStatus('CAMERA OFF');
    }
  };

  return (
    <main>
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
          <a href="#interface">INTERFACE</a><a href="#reactor">REACTOR</a><a href="#capabilities">CAPABILITIES</a><a href="#download">DOWNLOAD</a>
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
          <div className="hero-eye"><Eye /></div>
          <div className="hero-coordinate coord-top">OPTICAL SYSTEM <b>ACTIVE</b></div>
          <div className="hero-coordinate coord-bottom">42° 21' 18.2"N<br />71° 03' 27.8"W</div>
          <div className="hero-vertical">JX · PROTOTYPE 01</div>
        </div>

        <div className="welcome-panel reveal" id="interface">
          <div className="panel-heading">
          <div><span className="tiny-label">PUBLIC EXPERIENCE · NO ACCOUNT</span><h2>Ready when you are.</h2></div>
            <div className="panel-orb">JX</div>
          </div>
        <p className="panel-subtitle">Explore the browser demo immediately. No sign-in or profile is required.</p>
        <div className="access-list"><span><i className="status-light" /> INTERACTIVE 3D REACTOR</span><span><i className="status-light" /> OPTIONAL LOCAL HAND TRACKING</span><span><i className="status-light" /> BROWSER-SYNTHESIZED VOICE</span></div>
        <button className="button button-primary panel-action" type="button" onClick={goDashboard} disabled={navigationBusy} aria-busy={navigationBusy}>{navigationBusy ? <><span className="loading-spinner" /> OPENING…</> : <>OPEN THE INTERFACE <span>→</span></>}</button>
          {navigationBusy && <p className="transition-status" role="status"><span className="loading-spinner" /> OPENING THE SYSTEM DASHBOARD…</p>}
          {navigationError && <p className="feedback" role="alert">{navigationError}</p>}
        </div>
        <div className="hero-index">FIG. 001 <span>JARVIS X / INTERFACE</span></div>
      </section>

      <section className="dashboard section-shell reveal" id="dashboard">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-line" /> SYSTEM OVERVIEW <span className="eyebrow-index">02 / 04</span></div><h2>A little more<br /><span>in your hands.</span></h2></div>
          <p>This browser experience includes an interactive 3D reactor model, optional camera-based hand controls, and speech synthesis. It does not connect to your computer or operate as an AI assistant.</p>
        </div>
        <div className="dashboard-layout">
          <aside className="data-rail">
            <div className="data-block"><span className="tiny-label">INTERFACE STATUS</span><strong><i className="status-light" /> BROWSER DEMO READY</strong><small>PUBLIC ACCESS · NO ACCOUNT</small></div>
            <div className="data-block"><span className="tiny-label">INPUT SOURCE</span><strong>{cameraOn ? handStatus : 'POINTER / TOUCH'}</strong><small>{cameraOn ? 'VIDEO PROCESSED LOCALLY' : 'NO CAMERA REQUIRED'}</small></div>
            <div className="data-block graph-block"><span className="tiny-label">VISUAL INDEX · DEMO</span><div className="graph-value">92.8<small>%</small></div><svg viewBox="0 0 180 54" role="img" aria-label="Illustrative demo graph"><path d="M0 43 18 35 31 39 47 18 62 31 78 12 92 27 107 23 122 37 137 19 153 25 166 8 180 12" /></svg><small>ILLUSTRATIVE DISPLAY · NOT A SENSOR READING</small></div>
          </aside>
          <div className="reactor-stage">
            <div className="stage-label"><span>ARC REACTOR / MODEL 01</span><span>INTERACTIVE 3D</span></div>
            <Reactor exploded={exploded} dragging={isDragging} onPointerDown={() => setIsDragging(true)} onPointerUp={() => setIsDragging(false)} />
            <div className="stage-baseline"><span>ROTATION ENABLED</span><span>DRAG · PINCH · TOUCH</span></div>
          </div>
          <aside className="control-rail">
            <Eye />
            <button className={`camera-button ${cameraOn ? 'active' : ''}`} type="button" onClick={() => void toggleCamera()} disabled={cameraBusy} aria-busy={cameraBusy}>
              <span className="camera-icon">{cameraBusy ? <span className="loading-spinner" /> : cameraOn ? '◉' : '◎'}</span>{cameraBusy ? 'STARTING CAMERA' : cameraOn ? 'DISABLE CAMERA' : 'ENABLE HAND TRACKING'}<span className="camera-arrow">→</span>
            </button>
            <p className="privacy-note">Camera permission is requested only when you enable tracking. Frames are processed locally and are not uploaded.</p>
            <button className="sound-button" type="button" onClick={speakWelcome}>▶ &nbsp; PLAY SYSTEM GREETING</button>
            {cameraOn && <button className="camera-disable" type="button" onClick={() => { setCameraOn(false); setHandStatus('CAMERA OFF'); }}>TURN CAMERA OFF</button>}
            {cameraError && <p className="feedback camera-feedback" role="alert">{cameraError}</p>}
          </aside>
        </div>
        <div className="dashboard-footer"><span><i className="status-light" /> {cameraOn ? handStatus : 'PUBLIC BROWSER DEMO'}</span><span>INTERACTIVE WEBGL · OPTIONAL HAND TRACKING · SPEECH SYNTHESIS</span></div>
      </section>

      <section className="capabilities-section section-shell reveal" id="capabilities">
        <div className="capabilities-heading">
          <div><div className="eyebrow"><span className="eyebrow-line" /> WHAT YOU CAN DO <span className="eyebrow-index">BROWSER DEMO</span></div><h2>Explore the<br /><span>interface itself.</span></h2></div>
          <p>JARVIS X here is a cinematic web experience—not a computer-control agent. Its interactive features run in your browser.</p>
        </div>
        <div className="capabilities-grid">
          <article className="capability-card"><div className="capability-graphic graphic-orbit"><i /><i /><i /></div><span className="tiny-label">01 / 3D EXPLORATION</span><h3>Inspect the model.</h3><p>Drag or touch the procedural reactor model to rotate it. Use the explode control to separate its modeled layers.</p></article>
          <article className="capability-card"><div className="capability-graphic graphic-gesture"><i /><i /></div><span className="tiny-label">02 / OPTIONAL CAMERA</span><h3>Try hand gestures.</h3><p>Grant camera access to enable local hand tracking. Pinch and move over the reactor to rotate it; move both hands apart to expand the assembly.</p></article>
          <article className="capability-card"><div className="capability-graphic graphic-wave"><i /><i /><i /><i /><i /></div><span className="tiny-label">03 / SPEECH SYNTHESIS</span><h3>Hear the greeting.</h3><p>Play the Russian greeting with your device’s built-in speech synthesis. Voice quality and availability depend on the installed browser voices.</p></article>
        </div>
        <div className="how-to-use"><span className="tiny-label">HOW TO USE</span><p><b>01</b> Drag the reactor with a mouse or touch. <b>02</b> Select “Enable hand tracking” and allow camera access for gestures. <b>03</b> Use the explode/reassemble control or scroll to inspect the layers. Camera use is optional.</p></div>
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
        <div className="download-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> DESKTOP RELEASES <span className="eyebrow-index">DOWNLOADS</span></div><h2>The next move<br /><span>is yours.</span></h2></div><p>Get the Windows or macOS release. Installer integrity and publisher signatures are identified on each download card.</p></div>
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

function WindowsMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M4 9.2 20.2 7v15H4V9.2Zm18.3-2.5L44 4v18H22.3V6.7ZM4 24h16.2v15L4 36.8V24Zm18.3 0H44v18l-21.7-3.1V24Z" /></svg>;
}

function AppleMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M33.2 25.7c0-4.3 3.5-6.4 3.7-6.5-2-2.9-5.1-3.3-6.2-3.4-2.6-.3-5.1 1.6-6.4 1.6s-3.3-1.6-5.5-1.5c-2.8 0-5.4 1.7-6.8 4.2-2.9 5-.8 12.4 2 16.5 1.4 2 3 4.2 5.2 4.1 2.1-.1 2.9-1.3 5.5-1.3s3.3 1.3 5.5 1.2c2.3 0 3.7-2 5.1-4.1a18 18 0 0 0 2.3-4.8c-.1 0-4.4-1.7-4.4-6Zm-4.2-12.6c1.2-1.5 2-3.5 1.8-5.5-1.7.1-3.8 1.2-5 2.7-1.1 1.3-2.1 3.4-1.8 5.3 1.9.2 3.8-.9 5-2.5Z" /></svg>;
}

export default App;
