import React, { useEffect, useRef } from 'react';

export default function BattleFxCanvas({ fxQueue }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const effectsRef = useRef([]);
  const seenIdsRef = useRef(new Set());

  useEffect(() => {
    if (!fxQueue || fxQueue.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;

    for (const ev of fxQueue) {
      if (seenIdsRef.current.has(ev.id)) continue;
      seenIdsRef.current.add(ev.id);

      const p1Pos = { x: w * 0.27, y: h * 0.67 };
      const p2Pos = { x: w * 0.73, y: h * 0.34 };
      const from = ev.attacker === 'p1' ? p1Pos : p2Pos;
      const to = ev.attacker === 'p1' ? p2Pos : p1Pos;
      const now = performance.now();

      if (ev.kind === 'move') {
        effectsRef.current.push({
          kind: 'move',
          type: ev.moveType || 'Normal',
          category: ev.category || 'Physical',
          color: ev.color || '#60a5fa',
          from,
          to,
          start: now,
          duration: 850,
        });

        // Spawn elemental particles along the impact/beam
        const count = ev.category === 'Status' ? 24 : 36;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.5 + Math.random() * 5.5;
          const origin = ev.category === 'Status' ? from : to;
          particlesRef.current.push({
            x: origin.x + (Math.random() - 0.5) * 20,
            y: origin.y + (Math.random() - 0.5) * 20,
            vx: ev.category === 'Status' ? (Math.random() - 0.5) * 1.5 : Math.cos(angle) * speed,
            vy: ev.category === 'Status' ? -1.5 - Math.random() * 2.5 : Math.sin(angle) * speed,
            radius: 3 + Math.random() * 6,
            color: i % 3 === 0 ? '#ffffff' : ev.color || '#60a5fa',
            alpha: 1,
            decay: 0.02 + Math.random() * 0.02,
            delay: ev.category === 'Special' ? 260 : 120,
            born: now,
          });
        }
      } else if (ev.kind === 'boost' || ev.kind === 'unboost') {
        const target = ev.target === 'p1' ? p1Pos : p2Pos;
        const isUp = ev.kind === 'boost';
        const color = isUp ? '#22c55e' : '#ef4444';
        for (let i = 0; i < 22; i++) {
          particlesRef.current.push({
            x: target.x + (Math.random() - 0.5) * 70,
            y: target.y + (isUp ? 35 : -35) + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 0.8,
            vy: isUp ? -2.2 - Math.random() * 2.2 : 2.2 + Math.random() * 2.2,
            radius: 4 + Math.random() * 4,
            color: i % 4 === 0 ? '#ffffff' : color,
            alpha: 1,
            decay: 0.018,
            delay: i * 18,
            born: now,
            shape: isUp ? 'up' : 'down',
          });
        }
      } else if (ev.kind === 'mega') {
        const target = ev.target === 'p1' ? p1Pos : p2Pos;
        effectsRef.current.push({
          kind: 'mega',
          target,
          start: now,
          duration: 2200,
        });
        const rainbow = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00c7be', '#007aff', '#af52de'];
        for (let i = 0; i < 55; i++) {
          const angle = (i / 55) * Math.PI * 2;
          const speed = 2 + Math.random() * 4.5;
          particlesRef.current.push({
            x: target.x,
            y: target.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 4 + Math.random() * 5,
            color: rainbow[i % rainbow.length],
            alpha: 1,
            decay: 0.012,
            delay: 200 + (i % 10) * 35,
            born: now,
          });
        }
      } else if (ev.kind === 'zmove') {
        effectsRef.current.push({
          kind: 'zmove',
          from,
          to,
          color: ev.color || '#fbbf24',
          moveName: ev.moveName || 'Z-Move',
          start: now,
          duration: 4000,
        });
        for (let i = 0; i < 90; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 2 + Math.random() * 7.5;
          particlesRef.current.push({
            x: to.x,
            y: to.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 4 + Math.random() * 8,
            color: i % 2 === 0 ? '#fde047' : ev.color || '#f59e0b',
            alpha: 1,
            decay: 0.009,
            delay: 1900 + Math.random() * 500,
            born: now,
          });
        }
      }
    }
  }, [fxQueue]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const drawLightning = (x1, y1, x2, y2, color, segments = 8) => {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const jitter = (Math.random() - 0.5) * 38;
        ctx.lineTo(x1 + (x2 - x1) * t + jitter, y1 + (y2 - y1) * t + (Math.random() - 0.5) * 18);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const render = (now) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Render active effects
      effectsRef.current = effectsRef.current.filter((eff) => now - eff.start < eff.duration);
      for (const eff of effectsRef.current) {
        const progress = Math.min(1, (now - eff.start) / eff.duration);

        if (eff.kind === 'move') {
          if (eff.type === 'Electric' && progress < 0.75) {
            drawLightning(eff.to.x, 10, eff.to.x, eff.to.y, eff.color, 9);
            if (progress > 0.25) {
              drawLightning(eff.from.x, eff.from.y, eff.to.x, eff.to.y, eff.color, 7);
            }
          } else if (eff.category === 'Special') {
            const beamP = Math.min(1, progress / 0.55);
            const curX = eff.from.x + (eff.to.x - eff.from.x) * beamP;
            const curY = eff.from.y + (eff.to.y - eff.from.y) * beamP;
            ctx.save();
            const grad = ctx.createLinearGradient(eff.from.x, eff.from.y, curX, curY);
            grad.addColorStop(0, `${eff.color}22`);
            grad.addColorStop(0.7, eff.color);
            grad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 14 * (1 - progress * 0.5);
            ctx.lineCap = 'round';
            ctx.shadowColor = eff.color;
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.moveTo(eff.from.x, eff.from.y);
            ctx.lineTo(curX, curY);
            ctx.stroke();

            // Glowing orb head
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(curX, curY, 12 * (1 - progress * 0.4), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (eff.category === 'Physical') {
            // Slashing arcs + impact ring
            if (progress > 0.15 && progress < 0.85) {
              const r = (progress - 0.15) * 95;
              ctx.save();
              ctx.strokeStyle = eff.color;
              ctx.shadowColor = eff.color;
              ctx.shadowBlur = 15;
              ctx.lineWidth = 4;
              ctx.globalAlpha = 1 - progress;
              ctx.beginPath();
              ctx.arc(eff.to.x, eff.to.y, r, 0, Math.PI * 2);
              ctx.stroke();

              // Cross slash
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(eff.to.x - 40, eff.to.y - 40);
              ctx.lineTo(eff.to.x + 40, eff.to.y + 40);
              ctx.moveTo(eff.to.x + 40, eff.to.y - 40);
              ctx.lineTo(eff.to.x - 40, eff.to.y + 40);
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (eff.kind === 'mega') {
          ctx.save();
          ctx.fillStyle = `rgba(10, 5, 30, ${0.45 * Math.sin(progress * Math.PI)})`;
          ctx.fillRect(0, 0, w, h);
          const rings = 3;
          for (let r = 0; r < rings; r++) {
            const rp = (progress * 1.4 - r * 0.2) % 1;
            if (rp > 0) {
              ctx.strokeStyle = `hsla(${(progress * 360 + r * 90) % 360}, 95%, 65%, ${1 - rp})`;
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.arc(eff.target.x, eff.target.y, 18 + rp * 110, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ctx.restore();
        } else if (eff.kind === 'zmove') {
          ctx.save();
          // Dramatic darkened backdrop
          const bgAlpha = progress < 0.15 ? progress / 0.15 : progress > 0.85 ? (1 - progress) / 0.15 : 1;
          ctx.fillStyle = `rgba(4, 8, 22, ${0.72 * bgAlpha})`;
          ctx.fillRect(0, 0, w, h);

          // Phase 1 (0 - 0.45): Converging Z-Power energy beams into attacker
          if (progress < 0.48) {
            const charge = progress / 0.48;
            for (let i = 0; i < 8; i++) {
              const ang = (i / 8) * Math.PI * 2 + charge * 4;
              const dist = (1 - charge) * 180;
              ctx.strokeStyle = i % 2 === 0 ? '#fde047' : eff.color;
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(eff.from.x + Math.cos(ang) * dist, eff.from.y + Math.sin(ang) * dist);
              ctx.lineTo(eff.from.x, eff.from.y);
              ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 30;
            ctx.beginPath();
            ctx.arc(eff.from.x, eff.from.y, 10 + charge * 32, 0, Math.PI * 2);
            ctx.fill();
          }

          // Phase 2 (0.45 - 0.9): Massive Z-Move Hyper Beam + Detonation
          if (progress >= 0.45) {
            const p2 = Math.min(1, (progress - 0.45) / 0.35);
            const curX = eff.from.x + (eff.to.x - eff.from.x) * p2;
            const curY = eff.from.y + (eff.to.y - eff.from.y) * p2;
            ctx.strokeStyle = eff.color;
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = 35;
            ctx.lineWidth = 34 * (1 - (progress - 0.45) * 0.6);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(eff.from.x, eff.from.y);
            ctx.lineTo(curX, curY);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 14 * (1 - (progress - 0.45) * 0.6);
            ctx.beginPath();
            ctx.moveTo(eff.from.x, eff.from.y);
            ctx.lineTo(curX, curY);
            ctx.stroke();

            if (p2 > 0.7) {
              const blast = (progress - 0.65) / 0.35;
              ctx.strokeStyle = `rgba(253, 224, 71, ${Math.max(0, 1 - blast)})`;
              ctx.lineWidth = 8;
              ctx.beginPath();
              ctx.arc(eff.to.x, eff.to.y, 20 + blast * 170, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      }

      // Render particles
      const nextParticles = [];
      for (const p of particlesRef.current) {
        if (now - p.born < (p.delay || 0)) {
          nextParticles.push(p);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;

        if (p.shape === 'up' || p.shape === 'down') {
          const dir = p.shape === 'up' ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y + dir * p.radius);
          ctx.lineTo(p.x - p.radius * 0.8, p.y - dir * p.radius * 0.6);
          ctx.lineTo(p.x + p.radius * 0.8, p.y - dir * p.radius * 0.6);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        nextParticles.push(p);
      }
      particlesRef.current = nextParticles;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-20"
    />
  );
}
