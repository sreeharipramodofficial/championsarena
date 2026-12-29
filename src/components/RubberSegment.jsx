import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';

export default function RubberSegment({
  items = [],
  value,
  defaultValue,
  onChange,
  trackColor = 'rgba(15, 23, 42, 0.55)',
  thumbColor = 'rgba(255, 255, 255, 0.92)',
  textColor = '#f8fafc',
  activeTextColor = '#0f172a',
  size = 'md',
  radius = 13,
  inset = 4,
  equalSlots = true,
  stretch = 100,
  squash = 3,
  speed = 1,
  glide = 75,
  draggable = true,
  disabled = false,
  className = '',
}) {
  const isControlled = value !== undefined;
  const resolvedIndex = items.findIndex((it) => (typeof it === 'object' ? it.value : it) === (isControlled ? value : defaultValue));
  const [internalIndex, setInternalIndex] = useState(Math.max(0, resolvedIndex));
  const activeIndex = isControlled ? resolvedIndex : internalIndex;

  const [stretching, setStretching] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [thumbRect, setThumbRect] = useState({ left: 0, width: 0, visible: false });
  const trackRef = useRef(null);
  const btnRefs = useRef([]);

  const updateThumbRect = () => {
    if (activeIndex < 0 || !btnRefs.current[activeIndex]) {
      setThumbRect((r) => ({ ...r, visible: false }));
      return;
    }
    const btn = btnRefs.current[activeIndex];
    setThumbRect({
      left: btn.offsetLeft,
      width: btn.offsetWidth,
      visible: true,
    });
  };

  useLayoutEffect(() => {
    updateThumbRect();
    window.addEventListener('resize', updateThumbRect);
    return () => window.removeEventListener('resize', updateThumbRect);
  }, [activeIndex, items.length]);

  useEffect(() => {
    if (isControlled && resolvedIndex !== -1) {
      setStretching(true);
      const dur = Math.round(260 / Math.max(0.4, speed));
      const t = setTimeout(() => setStretching(false), dur);
      return () => clearTimeout(t);
    }
  }, [value]);

  const triggerRubber = (nextIdx) => {
    if (disabled || nextIdx === activeIndex || nextIdx < 0) return;
    setStretching(true);
    if (!isControlled) setInternalIndex(nextIdx);
    const dur = Math.round(280 / Math.max(0.4, speed));
    setTimeout(() => setStretching(false), dur);
    if (onChange) {
      const item = items[nextIdx];
      onChange(typeof item === 'object' ? item.value : item, nextIdx);
    }
  };

  const handlePointer = (clientX) => {
    if (!draggable || disabled || !trackRef.current || items.length === 0) return;
    const idx = btnRefs.current.findIndex((btn) => {
      if (!btn) return false;
      const r = btn.getBoundingClientRect();
      return clientX >= r.left && clientX <= r.right;
    });
    if (idx !== -1 && idx !== activeIndex) triggerRubber(idx);
  };

  const sizeStyles =
    size === 'sm'
      ? { height: 32, fontSize: 11, paddingX: 12 }
      : size === 'lg'
      ? { height: 46, fontSize: 14, paddingX: 16 }
      : { height: 38, fontSize: 12, paddingX: 14 };

  const scaleX = stretching ? 1 + (stretch / 100) * 0.14 : 1;
  const scaleY = stretching ? Math.max(0.86, 1 - squash * 0.03) : 1;
  const transitionMs = Math.round((240 + glide * 1.3) / Math.max(0.4, speed));

  return (
    <div
      ref={trackRef}
      onPointerDown={(e) => {
        if (draggable && !disabled) {
          setDragging(true);
          handlePointer(e.clientX);
        }
      }}
      onPointerMove={(e) => {
        if (dragging) handlePointer(e.clientX);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
      className={`relative inline-flex items-center select-none backdrop-blur-md border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_16px_rgba(0,0,0,0.22)] ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
      style={{
        background: trackColor,
        borderRadius: radius,
        padding: inset,
        height: sizeStyles.height,
        fontSize: sizeStyles.fontSize,
      }}
    >
      {/* Elastic Rubber Thumb (Measured exact width & position) */}
      {thumbRect.visible && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: inset,
            bottom: inset,
            left: thumbRect.left,
            width: thumbRect.width,
            background: thumbColor,
            borderRadius: Math.max(4, radius - inset),
            boxShadow:
              '0 2px 10px rgba(0, 0, 0, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.9)',
            transform: `scaleX(${scaleX}) scaleY(${scaleY})`,
            transition: `left ${transitionMs}ms cubic-bezier(0.34, 1.56, 0.64, 1), width ${transitionMs}ms cubic-bezier(0.34, 1.56, 0.64, 1), transform ${Math.round(
              transitionMs * 0.75
            )}ms cubic-bezier(0.34, 1.56, 0.64, 1)`,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}

      {items.map((item, i) => {
        const label = typeof item === 'object' ? item.label : item;
        const isActive = i === activeIndex;
        return (
          <button
            key={label + i}
            ref={(el) => (btnRefs.current[i] = el)}
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              triggerRubber(i);
            }}
            style={{
              flex: equalSlots ? '1 1 0%' : '0 0 auto',
              padding: `0 ${sizeStyles.paddingX}px`,
              color: isActive ? activeTextColor : textColor,
              transition: 'color 0.2s ease',
            }}
            className="relative z-10 h-full flex items-center justify-center gap-1.5 font-bold whitespace-nowrap bg-transparent border-0 outline-none cursor-pointer"
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
