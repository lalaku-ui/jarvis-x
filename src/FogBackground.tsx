import { useEffect, useRef } from 'react';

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
  float t = uTime * 0.026;
  float cloudA = fbm(p * 2.25 + vec2(t, -t * 0.63));
  float cloudB = fbm(p * 3.5 + vec2(-t * 0.8, t * 0.44) + cloudA * 0.72);
  float cloud = smoothstep(0.37, 0.84, cloudA * 0.76 + cloudB * 0.4);
  float edge = smoothstep(0.0, 0.24, uv.y) * smoothstep(0.0, 0.36, 1.0 - uv.y);
  float vignette = 1.0 - smoothstep(0.17, 0.94, distance(uv, vec2(0.5)));
  float density = cloud * edge * (0.42 + vignette * 0.58);
  vec3 ember = vec3(0.27, 0.014, 0.025);
  vec3 scarlet = vec3(0.56, 0.032, 0.047);
  vec3 color = mix(ember, scarlet, smoothstep(0.39, 0.82, cloudA));
  gl_FragColor = vec4(color, density * 0.34);
}`;

export default function FogBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!canvas || !gl) return;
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
      const resize = () => {
        const scale = Math.min(window.devicePixelRatio || 1, 1.35);
        canvas.width = Math.round(window.innerWidth * scale);
        canvas.height = Math.round(window.innerHeight * scale);
        gl!.viewport(0, 0, canvas.width, canvas.height);
        gl!.uniform2f(resolutionLocation, canvas.width, canvas.height);
      };
      const render = (now: number) => {
        if (disposed) return;
        if (!start) start = now;
        gl!.uniform1f(timeLocation, (now - start) / 1000);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        frame = requestAnimationFrame(render);
      };
      resize();
      window.addEventListener('resize', resize);
      frame = requestAnimationFrame(render);
      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', resize);
        if (program) gl!.deleteProgram(program);
      };
    } catch (error) {
      console.error('Animated fog could not be initialized.', error);
      return () => { disposed = true; cancelAnimationFrame(frame); };
    }
  }, []);
  return <canvas ref={canvasRef} className="fog-shader" aria-hidden="true" />;
}
