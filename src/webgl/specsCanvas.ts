// Interactive 3D Rotating Architectural Wireframe & Double-Wall Cross-Section of Material Flask
export function initSpecsCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = 0;
  const targetSpeed = 0.008;
  let hoverBoost = 0;
  let rafId = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onEnter = () => {
    hoverBoost = 0.018;
  };
  const onLeave = () => {
    hoverBoost = 0;
  };

  const parent = canvas.parentElement;
  parent?.addEventListener('pointerenter', onEnter);
  parent?.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const jarRings = [
    { y: -0.86, r: 0.56 },
    { y: -0.72, r: 0.68 },
    { y: -0.45, r: 0.68 },
    { y: 0.34, r: 0.68 },
    { y: 0.56, r: 0.58 },
    { y: 0.66, r: 0.50 },
    { y: 0.72, r: 0.54 },
    { y: 0.90, r: 0.54 },
    { y: 0.94, r: 0.50 },
  ];

  const FLAVOR_STROKE: Record<string, string> = {
    'spicy-red': 'rgba(210, 36, 30, 0.88)',
    classic: 'rgba(150, 48, 36, 0.88)',
    verde: 'rgba(42, 160, 62, 0.88)',
    cherry: 'rgba(217, 30, 42, 0.85)',
    orange: 'rgba(235, 102, 8, 0.85)',
    grape: 'rgba(130, 36, 178, 0.85)',
    'blue-raspberry': 'rgba(0, 118, 230, 0.85)',
  };

  const draw = () => {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const flavor =
      document.documentElement.getAttribute('data-flavor') || 'spicy-red';
    const line =
      document.documentElement.getAttribute('data-line') || 'carne-seca';
    const strokeMain = isDark
      ? 'rgba(239, 243, 241, 0.28)'
      : 'rgba(17, 22, 20, 0.24)';
    const strokeAccent = FLAVOR_STROKE[flavor] || FLAVOR_STROKE['spicy-red'];

    const cx = w * 0.68;
    const cy = h * 0.46;
    const scaleY = Math.min(w, h) * 0.36;
    const scaleX = scaleY * 0.86;

    if (!prefersReduced) {
      angle += targetSpeed + hoverBoost;
    }

    ctx.lineWidth = Math.max(1.2, w / 420);

    if (line === 'carne-seca') {
      // Rotating 3D stand-up resealable pouch wireframe
      const pouchLevels = [
        { y: -0.88, rx: 0.66, rz: 0.28 },
        { y: -0.62, rx: 0.68, rz: 0.24 },
        { y: -0.1, rx: 0.70, rz: 0.18 },
        { y: 0.42, rx: 0.70, rz: 0.12 },
        { y: 0.70, rx: 0.71, rz: 0.05 },
        { y: 0.88, rx: 0.71, rz: 0.02 },
      ];
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const proj = (x: number, y: number, z: number) => {
        const xr = x * cosA - z * sinA;
        const zr = x * sinA + z * cosA;
        return [cx + xr * scaleX, cy - y * scaleY + zr * scaleX * 0.18] as const;
      };

      const ptsPerRing = 16;
      for (let i = 0; i < pouchLevels.length; i++) {
        const { y, rx, rz } = pouchLevels[i];
        ctx.beginPath();
        ctx.strokeStyle = i === 4 ? strokeAccent : strokeMain;
        for (let s = 0; s <= ptsPerRing; s++) {
          const t = (s / ptsPerRing) * Math.PI * 2;
          const [px, py] = proj(Math.cos(t) * rx, y, Math.sin(t) * rz);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      const ribs = 10;
      for (let r = 0; r < ribs; r++) {
        const t = (r / ribs) * Math.PI * 2;
        ctx.beginPath();
        ctx.strokeStyle = r % 5 === 0 ? strokeAccent : strokeMain;
        for (let i = 0; i < pouchLevels.length; i++) {
          const { y, rx, rz } = pouchLevels[i];
          const [px, py] = proj(Math.cos(t) * rx, y, Math.sin(t) * rz);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < jarRings.length; i++) {
        const { y, r } = jarRings[i];
        ctx.beginPath();
        ctx.strokeStyle = i === 6 || i === 7 ? strokeAccent : strokeMain;
        const rx = r * scaleX;
        const ry = r * scaleX * 0.22;
        const py = cy - y * scaleY;
        ctx.ellipse(cx, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const meridians = 12;
      for (let m = 0; m < meridians; m++) {
        const theta = angle + (m * Math.PI * 2) / meridians;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        ctx.beginPath();
        ctx.strokeStyle = m % 3 === 0 ? strokeAccent : strokeMain;
        for (let i = 0; i < jarRings.length; i++) {
          const { y, r } = jarRings[i];
          const px = cx + cosT * r * scaleX;
          const py = cy - y * scaleY + sinT * r * scaleX * 0.22;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(draw);
    }
  };

  rafId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(rafId);
    parent?.removeEventListener('pointerenter', onEnter);
    parent?.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', resize);
  };
}
