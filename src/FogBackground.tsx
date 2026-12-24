import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const vertexShader = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentShader = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform float uTransition;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.52;
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = p * 2.03 + vec2(4.7, 8.2);
    amplitude *= 0.49;
  }
  return value;
}
void main() {
  vec2 uv = vUv;
  vec2 p = uv * vec2(uResolution.x / uResolution.y, 1.0);
  float t = uTime * 0.018;
  vec2 drift = vec2(t, -t * 0.58);
  vec2 warp = vec2(fbm(p * 1.35 + drift), fbm(p * 1.7 - drift + 13.4));
  float cloudA = fbm(p * 1.8 + warp * 1.5 + drift);
  float cloudB = fbm(p * 3.4 - warp * 0.85 - drift * 0.72);
  float cloud = smoothstep(0.43, 0.64, cloudA * 0.72 + cloudB * 0.4);
  float edge = smoothstep(0.0, 0.19, uv.y) * smoothstep(0.0, 0.28, 1.0 - uv.y);
  float density = cloud * edge * 0.37;
  float transitionCloud = smoothstep(0.18, 0.92, cloudA * 0.7 + cloudB * 0.5);
  density += transitionCloud * uTransition * 0.88;
  vec3 ember = vec3(0.19, 0.008, 0.02);
  vec3 scarlet = vec3(0.76, 0.036, 0.055);
  vec3 color = mix(ember, scarlet, smoothstep(0.37, 0.67, cloudA));
  gl_FragColor = vec4(color, density);
}`;

export default function FogBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fallback = fallbackRef.current;
    const onTransition = (event: Event) => {
      const active = (event as CustomEvent<{ active: boolean }>).detail.active;
      if (fallback) fallback.dataset.transition = active ? 'active' : 'idle';
    };
    window.addEventListener('jarvis-transition', onTransition);
    return () => window.removeEventListener('jarvis-transition', onTransition);
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas?.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' }) ?? null;
    } catch (error) {
      console.error('Animated fog could not create a WebGL context.', error);
    }
    if (!canvas || !gl) {
      if (fallbackRef.current) fallbackRef.current.dataset.active = 'true';
      return undefined;
    }
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Unable to initialize fog shader.');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const reason = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(`Fog shader compilation failed: ${reason}`);
      }
      return shader;
    };
    let program: WebGLProgram | null = null;
    let frame = 0;
    let start = 0;
    let disposed = false;
    try {
      program = gl.createProgram();
      if (!program) throw new Error('Unable to initialize fog program.');
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShader));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShader));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Fog program link failed: ${gl.getProgramInfoLog(program)}`);
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const buffer = gl.createBuffer();
      if (!buffer) throw new Error('Unable to initialize fog geometry.');
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const timeLocation = gl.getUniformLocation(program, 'uTime');
      const resolutionLocation = gl.getUniformLocation(program, 'uResolution');
      const transitionLocation = gl.getUniformLocation(program, 'uTransition');
      const transition = { value: 0 };
      const onTransition = (event: Event) => {
        const active = (event as CustomEvent<{ active: boolean }>).detail.active;
        gsap.killTweensOf(transition);
        gsap.to(transition, {
          value: active ? 1 : 0,
          duration: active ? 0.48 : 0.92,
          ease: active ? 'power2.inOut' : 'power3.out',
        });
      };
      const onContextLost = (event: Event) => {
        event.preventDefault();
        if (fallbackRef.current) fallbackRef.current.dataset.active = 'true';
      };
      canvas.addEventListener('webglcontextlost', onContextLost);
      window.addEventListener('jarvis-transition', onTransition);
      const resize = () => {
        const quality = window.innerWidth < 740 ? 0.42 : 0.56;
        canvas.width = Math.max(1, Math.round(window.innerWidth * quality));
        canvas.height = Math.max(1, Math.round(window.innerHeight * quality));
        gl!.viewport(0, 0, canvas.width, canvas.height);
        gl!.uniform2f(resolutionLocation, canvas.width, canvas.height);
      };
      const render = (now: number) => {
        if (disposed) return;
        if (document.hidden) return;
        if (!start) start = now;
        gl!.uniform1f(timeLocation, (now - start) / 1000);
        gl!.uniform1f(transitionLocation, transition.value);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        frame = requestAnimationFrame(render);
      };
      const resume = () => {
        if (!document.hidden && !disposed) frame = requestAnimationFrame(render);
      };
      resize();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', resume);
      frame = requestAnimationFrame(render);
      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', resume);
        window.removeEventListener('jarvis-transition', onTransition);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        gsap.killTweensOf(transition);
        if (program) gl!.deleteProgram(program);
      };
    } catch (error) {
      console.error('Animated fog could not be initialized.', error);
      if (fallbackRef.current) fallbackRef.current.dataset.active = 'true';
      return () => { disposed = true; cancelAnimationFrame(frame); };
    }
  }, []);
  return (
    <>
      <div ref={fallbackRef} className="fog-layer" style={{ '--fog-texture': `url("${import.meta.env.BASE_URL}fog-texture.svg")` } as React.CSSProperties} aria-hidden="true" />
      <canvas ref={canvasRef} className="fog-shader" aria-hidden="true" />
    </>
  );
}
