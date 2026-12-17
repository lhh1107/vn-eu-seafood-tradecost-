import React, { useEffect, useRef, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { cn } from '../../lib/utils';

/**
 * Magic UI–inspired smooth spring number ticker for live financial readouts.
 */
export function NumberTicker({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const spring = useSpring(value, { stiffness: 120, damping: 22, mass: 0.6 });
  const display = useTransform(spring, (latest) => {
    const sign = latest < 0 ? '-' : '';
    const formatted = Math.abs(latest).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${sign}${prefix}${formatted}${suffix}`;
  });

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return <motion.span className={cn('font-mono-num', className)}>{display}</motion.span>;
}

/**
 * Magic UI–inspired cursor-tracking spotlight card with refined hairline borders.
 */
export function MagicCard({
  children,
  className,
  beam = false,
}: {
  children: React.ReactNode;
  className?: string;
  beam?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, visible: false });

  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const r = ref.current.getBoundingClientRect();
        setSpot({ x: e.clientX - r.left, y: e.clientY - r.top, visible: true });
      }}
      onMouseLeave={() => setSpot((s) => ({ ...s, visible: false }))}
      className={cn(
        'relative rounded-2xl overflow-hidden',
        beam ? 'p-[1.5px]' : 'editorial-card',
        className
      )}
    >
      {/* Optional Magic UI Border Beam (used sparingly on primary hero readout) */}
      {beam && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div
            className="border-beam-ring absolute -inset-[120%] opacity-85 dark:opacity-90"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, transparent 275deg, var(--brand-signal) 315deg, var(--brand-teal) 345deg, transparent 360deg)',
            }}
          />
        </div>
      )}

      <div className={cn('relative z-10 h-full w-full rounded-[15px]', beam && 'editorial-card border-0')}>
        {/* Subtle cursor spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[15px] transition-opacity duration-300"
          style={{
            opacity: spot.visible ? 1 : 0,
            background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, rgba(200, 75, 49, 0.08), transparent 60%)`,
          }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}

/**
 * Magic UI–inspired BlurFade entrance container.
 */
export function BlurFade({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -6, filter: 'blur(3px)' }}
      transition={{ duration: 0.28, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Magic UI–inspired live market telemetry marquee strip (pauses on hover).
 */
export function TelemetryMarquee({ items }: { items: { label: string; value: string; tone?: string }[] }) {
  const repeated = [...items, ...items];
  return (
    <div className="marquee-container overflow-hidden border-b border-[var(--border-soft)] bg-[var(--bg-subtle)]/80 py-1.5 no-print">
      <div className="marquee-track gap-8 px-4 text-[11px]">
        {repeated.map((item, idx) => (
          <div key={idx} className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-signal)] opacity-75" />
            <span className="text-[var(--text-muted)] uppercase tracking-wider font-medium">{item.label}</span>
            <span className={cn('font-mono-num font-semibold text-[var(--text-main)]', item.tone)}>
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Bespoke Maritime Corridor Route Visualizer (Vietnam -> EU Gateway -> BCP -> Destination).
 */
export function MaritimeCorridorDiagram({
  originCode,
  gatewayPort,
  destName,
  transitRange,
  holdDays,
  isLandlocked,
  inlandKm,
  iuuRegime,
  isAir,
  lang,
}: {
  originCode: string;
  gatewayPort: string;
  destName: string;
  transitRange: [number, number];
  holdDays: number;
  isLandlocked: boolean;
  inlandKm: number;
  iuuRegime: 'GREEN_CARD' | 'YELLOW_CARD' | 'RED_CARD';
  isAir: boolean;
  lang: 'vi' | 'en';
}) {
  const holdColor =
    iuuRegime === 'RED_CARD'
      ? 'var(--brand-crimson)'
      : holdDays > 7
        ? 'var(--brand-brass)'
        : 'var(--brand-teal)';

  const shortGateway = gatewayPort.split('(')[0].split('→')[0].trim();

  return (
    <div className="editorial-subtle rounded-xl px-4 py-3">
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)] mb-2">
        <span>{lang === 'vi' ? 'Hải trình & Điểm nghẽn thông quan' : 'Maritime Corridor & Border Dwell'}</span>
        <span className="font-mono-num text-[var(--text-sub)]">
          {isAir ? 'AIR COLD-CHAIN' : 'REEFER SEA CORRIDOR'}
        </span>
      </div>

      <svg viewBox="0 0 640 76" className="w-full h-16 overflow-visible" role="img" aria-label="Shipping route timeline">
        {/* Sea/Air Segment */}
        <line
          x1="56"
          y1="30"
          x2="310"
          y2="30"
          stroke="var(--brand-ink)"
          strokeOpacity="0.22"
          strokeWidth="2.5"
        />
        <line
          x1="56"
          y1="30"
          x2="310"
          y2="30"
          stroke="var(--brand-teal)"
          strokeWidth="2.5"
          className="animate-sea-route"
        />

        {/* BCP Hold Segment */}
        <line
          x1="310"
          y1="30"
          x2="470"
          y2="30"
          stroke={holdColor}
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Inland EU Delivery Segment */}
        <line
          x1="470"
          y1="30"
          x2="584"
          y2="30"
          stroke="var(--brand-signal)"
          strokeWidth="2"
          strokeDasharray={isLandlocked ? '4 4' : 'none'}
          strokeOpacity={isLandlocked ? 0.9 : 0.4}
        />

        {/* Node 1: Origin VN */}
        <circle cx="56" cy="30" r="7" fill="var(--bg-card)" stroke="var(--brand-ink)" strokeWidth="2.5" />
        <text x="56" y="13" textAnchor="middle" fill="var(--text-main)" fontSize="11" fontWeight="700" fontFamily="var(--font-mono)">
          {originCode}
        </text>
        <text x="56" y="54" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-sans)">
          Vietnam
        </text>

        {/* Sea Transit Label */}
        <rect x="130" y="16" width="106" height="22" rx="11" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1" />
        <text x="183" y="30.5" textAnchor="middle" fill="var(--text-main)" fontSize="10" fontWeight="600" fontFamily="var(--font-mono)">
          {transitRange[0]}–{transitRange[1]}d {isAir ? 'Air' : 'Sea'}
        </text>

        {/* Node 2: EU Gateway BCP */}
        <circle cx="310" cy="30" r="7" fill="var(--bg-card)" stroke={holdColor} strokeWidth="2.5" />
        <text x="310" y="13" textAnchor="middle" fill="var(--text-main)" fontSize="10.5" fontWeight="600" fontFamily="var(--font-sans)">
          {shortGateway}
        </text>
        <text x="310" y="54" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-sans)">
          EU BCP
        </text>

        {/* Hold Days Pill */}
        <rect x="352" y="16" width="80" height="22" rx="11" fill={holdColor} />
        <text x="392" y="30.5" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700" fontFamily="var(--font-mono)">
          +{holdDays}d Hold
        </text>

        {/* Node 3: Customs Released */}
        <circle cx="470" cy="30" r="5.5" fill={holdColor} />
        <text x="470" y="54" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-sans)">
          {lang === 'vi' ? 'Thông quan' : 'Cleared'}
        </text>

        {/* Node 4: Final EU Market */}
        <circle cx="584" cy="30" r="7" fill="var(--brand-signal)" />
        <text x="584" y="13" textAnchor="middle" fill="var(--text-main)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
          {destName}
        </text>
        <text x="584" y="54" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-mono)">
          {isLandlocked ? `+${inlandKm}km` : 'Port/EU'}
        </text>
      </svg>
    </div>
  );
}
