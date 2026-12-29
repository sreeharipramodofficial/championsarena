import React, { useState, useRef } from 'react';

export function GlassGroup({ children, merge = 3, style = {}, className = '' }) {
  return (
    <div
      className={`glass-group ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: `${Math.max(4, merge * 4)}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function GlassLens({ value = 0, count = 3 }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 4,
        bottom: 4,
        left: `calc(${(value / Math.max(1, count)) * 100}% + 4px)`,
        width: `calc(${100 / Math.max(1, count)}% - 8px)`,
        borderRadius: 999,
        background: 'rgba(255, 255, 255, 0.32)',
        boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.85), 0 2px 10px rgba(0,0,0,0.2)',
        border: '1px solid rgba(255,255,255,0.65)',
        transition: 'left 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
}

export default function GlassSurface({
  children,
  width,
  height,
  borderRadius = 20,
  tint = 'auto',
  tintOpacity = 0.35,
  frost = 4,
  refraction = 0.95,
  depth = 20,
  zoom = 1.06,
  shine = 3,
  lightAngle = 0,
  shadow = 0.45,
  saturation = 1.45,
  brightness = 1.05,
  elasticity = 1.06,
  followPointer = true,
  onClick,
  className = '',
  style = {},
  disabled = false,
  type = 'button',
}) {
  const ref = useRef(null);
  const [pointer, setPointer] = useState({ x: 50, y: 50, hovered: false, pressed: false });

  const handleMouseMove = (e) => {
    if (!followPointer || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer((p) => ({ ...p, x, y }));
  };

  const bgTint =
    tint === 'auto'
      ? `linear-gradient(135deg, rgba(255,255,255,${Math.min(0.38, tintOpacity * 0.5)}), rgba(255,255,255,${Math.min(
          0.14,
          tintOpacity * 0.2
        )}))`
      : tint;

  const scale = pointer.pressed ? 0.96 : pointer.hovered ? Math.min(1.04, 1 + (elasticity - 1) * 0.4) : 1;

  const computedStyle = {
    position: 'relative',
    width: width ? (typeof width === 'number' ? `${width}px` : width) : 'auto',
    height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
    padding: width ? undefined : '0 16px',
    borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
    background: bgTint,
    backdropFilter: `blur(${Math.max(8, frost * 3.5)}px) saturate(${saturation}) brightness(${brightness})`,
    WebkitBackdropFilter: `blur(${Math.max(8, frost * 3.5)}px) saturate(${saturation}) brightness(${brightness})`,
    border: '1px solid rgba(255, 255, 255, 0.58)',
    boxShadow: `
      0 ${Math.round(depth * 0.45)}px ${Math.round(depth * 1.15)}px rgba(5, 12, 28, ${shadow * 0.6}),
      inset 0 1px ${Math.round(shine * 2)}px rgba(255, 255, 255, 0.85),
      inset 0 -1px ${Math.round(refraction * 5)}px rgba(255, 255, 255, 0.28)
    `,
    transform: `scale(${scale})`,
    transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease, filter 0.2s ease',
    overflow: 'hidden',
    cursor: disabled ? 'not-allowed' : onClick ? 'pointer' : 'default',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    ...style,
  };

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      ref={ref}
      type={onClick ? type : undefined}
      disabled={onClick ? disabled : undefined}
      onClick={onClick}
      onMouseEnter={() => setPointer((p) => ({ ...p, hovered: true }))}
      onMouseLeave={() => setPointer({ x: 50, y: 50, hovered: false, pressed: false })}
      onMouseDown={() => setPointer((p) => ({ ...p, pressed: true }))}
      onMouseUp={() => setPointer((p) => ({ ...p, pressed: false }))}
      onMouseMove={handleMouseMove}
      className={`select-none ${className}`}
      style={computedStyle}
    >
      {/* Reflective specular highlight */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            pointer.hovered && followPointer
              ? `radial-gradient(circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.12) 48%, transparent 78%)`
              : `linear-gradient(${130 + lightAngle}deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.05) 45%, rgba(255,255,255,0.18) 100%)`,
          pointerEvents: 'none',
          transform: pointer.hovered ? `scale(${Math.min(1.08, zoom)})` : 'scale(1)',
          transition: 'transform 0.25s ease',
        }}
      />
      <span className="relative z-10 flex items-center justify-center gap-1.5 w-full h-full">
        {children}
      </span>
    </Tag>
  );
}
