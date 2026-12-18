import { useEffect, useRef } from "react";
import land from "./land.json";

const turn = 2 * Math.PI;
const radius = 118;

// Natural Earth 1:110m land, sampled in latitude bands with equal dot spacing.
const points = land.flatMap((row, i) => {
  const latitude = Math.PI * (0.5 - (i + 0.5) / land.length);
  const parallel = Math.cos(latitude);
  return [...row].flatMap((bit, j) => {
    if (bit === "0") return [];
    const longitude = turn * ((j + 0.5) / row.length - 0.5);
    return [{
      x: parallel * Math.sin(longitude),
      y: Math.sin(latitude),
      z: parallel * Math.cos(longitude),
    }];
  });
});

const tracks = [
  { rx: 149, ry: 52, tilt: 0.72, speed: -turn / 5.4, color: "#ec4899", tail: "#8b5cf6", size: 3.5 },
  { rx: 166, ry: 46, tilt: -0.39, speed: turn / 3.7, color: "#22d3ee", tail: "#06b6d4", size: 4.7 },
];

// Two offset particles keep one trail visible while its twin passes behind Earth.
function orbits(ctx: CanvasRenderingContext2D, time: number, front: boolean) {
  for (const track of tracks) {
    const { rx, ry, tilt, speed, color, tail, size } = track;
    ctx.save();
    ctx.rotate(tilt + 0.075 * Math.sin(0.72 * time));
    const start = front ? 0 : Math.PI;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, start, start + Math.PI);
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = front ? "rgba(165, 243, 252, 0.28)" : "rgba(139, 92, 246, 0.16)";
    ctx.stroke();

    const phase = time * speed + 0.4;
    const count = speed > 0 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const head = phase + i * Math.PI;
      const step = Math.sign(speed) * 0.027;
      ctx.strokeStyle = color;
      ctx.lineCap = "round";
      for (let k = 56; k > 0; k--) {
        const a = head - k * step;
        if ((Math.sin(a) > 0) !== front) continue;
        ctx.globalAlpha = (1 - k / 57) ** 2;
        ctx.lineWidth = 0.45 + size * 0.44 * ctx.globalAlpha;
        ctx.beginPath();
        ctx.moveTo(rx * Math.cos(a), ry * Math.sin(a));
        ctx.lineTo(rx * Math.cos(a + step), ry * Math.sin(a + step));
        ctx.stroke();
      }
      const depth = Math.sin(head);
      if ((depth > 0) !== front) continue;
      const x = rx * Math.cos(head),
        y = ry * depth;
      const r = size * (1 + 0.32 * depth);
      ctx.globalAlpha = 1;
      const bead = ctx.createRadialGradient(x - 0.3 * r, y - 0.45 * r, 0, x, y, r);
      bead.addColorStop(0, "#ffffff");
      bead.addColorStop(0.45, color);
      bead.addColorStop(1, tail);
      ctx.fillStyle = bead;
      ctx.shadowColor = color;
      ctx.shadowBlur = 3.5 * r;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, turn);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = color;
    }
    ctx.restore();
  }
}

function pulse(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#10f5a0";
  ctx.fillStyle = "#10f5a0";
  ctx.globalAlpha = Math.sin(phase * Math.PI);
  ctx.beginPath();
  ctx.arc(0, 0, 2.7, 0, turn);
  ctx.fill();
  ctx.globalAlpha *= 1 - phase;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 3 + 14 * phase, 0, turn);
  ctx.stroke();
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, time: number) {
  ctx.clearRect(-180, -140, 360, 280);
  orbits(ctx, time, false);

  // Atmospheric halo around the globe
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, 0, turn);
  const halo = ctx.createRadialGradient(0, 0, radius * 0.78, 0, 0, radius + 5);
  halo.addColorStop(0, "rgba(34, 211, 238, 0)");
  halo.addColorStop(1, "rgba(34, 211, 238, 0.24)");
  ctx.fillStyle = halo;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, turn);
  const light = ctx.createRadialGradient(-42, -52, 8, 0, 0, radius);
  light.addColorStop(0, "#1c2860");
  light.addColorStop(0.58, "#10173e");
  light.addColorStop(0.92, "#090d26");
  light.addColorStop(1, "#182459");
  ctx.fillStyle = light;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(103, 232, 249, 0.28)";
  ctx.stroke();

  const rotation = 0.32 + time * 0.38;
  const c = Math.cos(rotation),
    s = Math.sin(rotation);
  ctx.save();
  ctx.rotate(0.14);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const depth = p.z * c + p.x * s;
    const z = depth * 0.94 + p.y * 0.341;
    if (z <= 0) continue;
    const x = p.x * c - p.z * s;
    const y = depth * 0.341 - p.y * 0.94;
    ctx.fillStyle = i % 5 === 0 ? "#a78bfa" : "#67e8f9";
    ctx.globalAlpha = 0.2 + 0.78 * z;
    ctx.beginPath();
    ctx.arc(x * radius, y * radius, 0.58 + 0.76 * z, 0, turn);
    ctx.fill();
    if (z > 0.48 && i % 277 === 0) {
      const phase = (time + (i / 277) * 1.37) % 3.6;
      if (phase < 1.4) pulse(ctx, x * radius, y * radius, phase / 1.4);
    }
  }
  ctx.restore();
  orbits(ctx, time, true);
}

export default function ScanGlobe() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 360, 280);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      time = 0,
      previous = 0;
    function tick(now: number) {
      time += Math.min(now - previous, 50) / 1000;
      previous = now;
      draw(ctx!, time);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      draw(ctx!, time);
      previous = performance.now();
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, []);
  return <canvas ref={ref} width="720" height="560" aria-hidden="true" />;
}
