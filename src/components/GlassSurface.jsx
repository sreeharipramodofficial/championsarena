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

export function GlassLens({ value = 0, count = 3, onChange }) {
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
        background: 'rgba(255, 255, 255, 0.28)',
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.65), 0 2px 8px rgba(0,0,0,0.18)',
        border: '1px solid rgba(255,255,255,0.45)',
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
  tintOpacity = 0.55,
  frost = 3.5,
  refraction = 0.95,
  depth = 20,
  zoom = 1.05,
  shine = 2.5,
  lightAngle = 0,
  shadow = 0.45,
  saturation = 1.3,
  brightness = 1,
  elasticity = 1.05,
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
      ? `rgba(255, 255, 255, ${Math.min(0.45, tintOpacity * 0.38)})`
      : tint;

  const scale = pointer.pressed ? 0.97 : pointer.hovered ? Math.min(1.04, 1 + (elasticity - 1) * 0.35) : 1;

  const computedStyle = {
    position: 'relative',
    width: width ? (typeof width === 'number' ? `${width}px` : width) : undefined,
    height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
    borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
    background: bgTint,
    backdropFilter: `blur(${Math.max(4, frost * 3.2)}px) saturate(${saturation}) brightness(${brightness})`,
    WebkitBackdropFilter: `blur(${Math.max(4, frost * 3.2)}px) saturate(${saturation}) brightness(${brightness})`,
    border: '1px solid rgba(255, 255, 255, 0.42)',
    boxShadow: `
      0 ${Math.round(depth * 0.45)}px ${Math.round(depth * 1.1)}px rgba(10, 20, 45, ${shadow * 0.55}),
      inset 0 1px ${Math.round(shine * 2)}px rgba(255, 255, 255, 0.72),
      inset 0 -1px ${Math.round(refraction * 4)}px rgba(255, 255, 255, 0.22)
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
      {/* Specular shine & pointer-follow refraction */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: pointer.hovered && followPointer
            ? `radial-gradient(circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.06) 55%, transparent 80%)`
            : `linear-gradient(${135 + lightAngle}deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 55%, rgba(255,255,255,0.12) 100%)`,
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
