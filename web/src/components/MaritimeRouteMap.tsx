import React, { useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { Compass, Plane, Ship, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import type { DestCluster, EuMemberCountry, PortHub } from '../data/euCatalog';
import type { IuuRegime } from '../lib/tradeCostEngine';
import type { Lang } from '../lib/i18n';
import { cn } from '../lib/utils';
import type { ThemeMode } from './ui/Primitives';

interface MaritimeRouteMapProps {
  originHub: PortHub;
  destHub: PortHub;
  country: EuMemberCountry;
  isAir: boolean;
  iuuRegime: IuuRegime;
  holdDays: number;
  lang: Lang;
  theme: ThemeMode;
}

type SeaRouting = 'CAPE' | 'SUEZ';

// Bounds extended to 121°E so Hoang Sa (112°E) & Truong Sa (114.2°E) sit comfortably inside the East Sea
const LON_MIN = -16;
const LON_MAX = 121;
const LAT_MIN = -39;
const LAT_MAX = 64;
const W = 780;
const H = 420;

function project(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * W;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * H;
  return [x, y];
}

function ringToPath(ring: number[][]): string {
  if (ring.length < 2) return '';
  let d = '';
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = project(ring[i][0], ring[i][1]);
    d += i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : `L${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d + 'Z';
}

function geometryToPath(geom: any): string {
  if (!geom) return '';
  if (geom.type === 'Polygon') return geom.coordinates.map(ringToPath).join(' ');
  if (geom.type === 'MultiPolygon') {
    return geom.coordinates.map((poly: number[][][]) => poly.map(ringToPath).join(' ')).join(' ');
  }
  return '';
}

function smoothGeoPath(coords: [number, number][]): string {
  const pts = coords.map(([lon, lat]) => project(lon, lat));
  if (pts.length < 2) return '';
  if (pts.length === 2) {
    return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} L${pts[1][0].toFixed(1)},${pts[1][1].toFixed(1)}`;
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

function airArcPath(start: [number, number], end: [number, number]): string {
  const [x1, y1] = project(start[0], start[1]);
  const [x2, y2] = project(end[0], end[1]);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 - 48;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

const ISO3_TO_NUM: Record<string, string> = {
  VNM: '704',
  NLD: '528', DEU: '276', BEL: '056', FRA: '250', ESP: '724', ITA: '380',
  PRT: '620', DNK: '208', SWE: '752', POL: '616', IRL: '372', FIN: '246',
  GRC: '300', SVN: '705', HRV: '191', ROU: '642', BGR: '100', LTU: '440',
  LVA: '428', EST: '233', CYP: '196', MLT: '470', AUT: '040', CZE: '203',
  HUN: '348', SVK: '703', LUX: '442',
};
const EU27_NUM_SET = new Set(Object.entries(ISO3_TO_NUM).filter(([k]) => k !== 'VNM').map(([, v]) => v));

// Vietnam Sovereignty Archipelagos (Hoang Sa & Truong Sa)
const HOANG_SA_ISLANDS: [number, number][] = [
  [111.55, 16.52], [112.33, 16.84], [111.88, 16.25], [112.60, 16.55], [111.20, 15.78],
];
const TRUONG_SA_ISLANDS: [number, number][] = [
  [111.92, 8.64], [112.90, 9.55], [114.22, 10.37], [114.36, 11.43], [115.85, 10.72], [113.84, 7.86],
];

function buildSeaWaypoints(
  originHub: PortHub,
  destHub: PortHub,
  cluster: DestCluster,
  routing: SeaRouting
): { waypoints: [number, number][]; distanceNm: number } {
  const start = originHub.coord;
  const gateway = destHub.coord;

  const vnToSg: [number, number][] =
    originHub.code === 'VNHPH'
      ? [start, [109.7, 15.0], [109.0, 9.5], [103.82, 1.26]]
      : originHub.code === 'VNDAD' || originHub.code === 'VNUIH'
        ? [start, [109.6, 10.2], [103.82, 1.26]]
        : [start, [105.4, 5.2], [103.82, 1.26]];

  const feederExtraNm = originHub.code === 'VNHPH' ? 580 : originHub.code === 'VNDAD' ? 310 : originHub.code === 'VNUIH' ? 210 : 0;

  if (routing === 'CAPE') {
    const capeCore: [number, number][] = [
      [99.5, 5.2], [81.0, 5.2], [58.0, -10.5], [39.0, -26.5],
      [18.4, -35.2], [6.5, -18.0], [-8.5, 1.5], [-15.2, 15.0], [-13.5, 29.5],
    ];
    if (cluster === 'NORTH_EUROPE') {
      return { waypoints: [...vnToSg, ...capeCore, [-10.2, 43.2], [-5.2, 49.2], gateway], distanceNm: 12180 + feederExtraNm };
    } else if (cluster === 'WEST_MED') {
      const approach: [number, number][] =
        destHub.code === 'ESVGO' || destHub.code === 'PTLEI' || destHub.code === 'PTLIS' || destHub.code === 'PTSIE'
          ? [[-11.2, 37.5], gateway]
          : [[-5.6, 35.9], gateway];
      return { waypoints: [...vnToSg, ...capeCore, ...approach], distanceNm: 11350 + feederExtraNm };
    } else {
      return { waypoints: [...vnToSg, ...capeCore, [-5.6, 35.9], [5.0, 38.2], [13.5, 39.0], gateway], distanceNm: 12080 + feederExtraNm };
    }
  } else {
    const suezCore: [number, number][] = [
      [99.5, 5.2], [80.2, 5.8], [62.0, 12.2], [44.2, 12.4], [37.8, 21.5], [32.4, 30.8],
    ];
    if (cluster === 'EAST_CENTRAL_MED') {
      return { waypoints: [...vnToSg, ...suezCore, [22.0, 35.2], [15.5, 39.5], gateway], distanceNm: 7550 + feederExtraNm };
    } else if (cluster === 'WEST_MED') {
      return { waypoints: [...vnToSg, ...suezCore, [15.0, 36.2], [4.5, 38.2], gateway], distanceNm: 8070 + feederExtraNm };
    } else {
      return {
        waypoints: [...vnToSg, ...suezCore, [14.5, 36.4], [-5.6, 35.9], [-10.2, 43.2], [-5.2, 49.2], gateway],
        distanceNm: 8970 + feederExtraNm,
      };
    }
  }
}

export function MaritimeRouteMap({
  originHub,
  destHub,
  country,
  isAir,
  iuuRegime,
  holdDays,
  lang,
  theme,
}: MaritimeRouteMapProps) {
  const [seaRouting, setSeaRouting] = useState<SeaRouting>('CAPE');
  // ViewBox Zoom & Pan state
  const [zoom, setZoom] = useState<number>(1);
  const [center, setCenter] = useState<[number, number]>([W / 2, H / 2]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; cx: number; cy: number } | null>(null);

  const applyFocus = (targetZoom: number, lon: number, lat: number) => {
    const [px, py] = project(lon, lat);
    const vw = W / targetZoom;
    const vh = H / targetZoom;
    const clampedX = Math.max(vw / 2, Math.min(W - vw / 2, px));
    const clampedY = Math.max(vh / 2, Math.min(H - vh / 2, py));
    setZoom(targetZoom);
    setCenter([clampedX, clampedY]);
  };

  const resetView = () => {
    setZoom(1);
    setCenter([W / 2, H / 2]);
  };

  const stepZoom = (delta: number) => {
    const next = Math.max(1, Math.min(4.2, Number((zoom + delta).toFixed(2))));
    if (next <= 1.01) {
      resetView();
      return;
    }
    const vw = W / next;
    const vh = H / next;
    setZoom(next);
    setCenter([
      Math.max(vw / 2, Math.min(W - vw / 2, center[0])),
      Math.max(vh / 2, Math.min(H - vh / 2, center[1])),
    ]);
  };

  const vbW = W / zoom;
  const vbH = H / zoom;
  const vbX = center[0] - vbW / 2;
  const vbY = center[1] - vbH / 2;
  const invScale = 1 / Math.sqrt(zoom); // Keep strokes/labels sharp while zooming

  const countryShapes = useMemo(() => {
    const topo = countriesAtlas as unknown as Topology<{ countries: GeometryCollection }>;
    const fc = feature(topo, topo.objects.countries);
    return fc.features
      .map((f) => ({ id: String(f.id).padStart(3, '0'), d: geometryToPath(f.geometry) }))
      .filter((x) => x.d.length > 0);
  }, []);

  const targetNumId = ISO3_TO_NUM[country.iso3] || '528';
  const effectiveCluster = destHub.cluster || country.cluster;

  const capeRoute = useMemo(
    () => buildSeaWaypoints(originHub, destHub, effectiveCluster, 'CAPE'),
    [originHub, destHub, effectiveCluster]
  );
  const suezRoute = useMemo(
    () => buildSeaWaypoints(originHub, destHub, effectiveCluster, 'SUEZ'),
    [originHub, destHub, effectiveCluster]
  );

  const activeSea = seaRouting === 'CAPE' ? capeRoute : suezRoute;
  const altSea = seaRouting === 'CAPE' ? suezRoute : capeRoute;

  const activePathD = isAir ? airArcPath(originHub.coord, destHub.coord) : smoothGeoPath(activeSea.waypoints);
  const altPathD = isAir ? '' : smoothGeoPath(altSea.waypoints);

  const originXY = project(originHub.coord[0], originHub.coord[1]);
  const sgXY = project(103.82, 1.26);
  const capeXY = project(18.4, -35.2);
  const suezXY = project(32.4, 30.8);
  const gatewayXY = project(destHub.coord[0], destHub.coord[1]);
  const capitalXY = !isAir && country.landlocked && country.capitalCoord ? project(country.capitalCoord[0], country.capitalCoord[1]) : null;
  const hsLabelXY = project(112.1, 16.5);
  const tsLabelXY = project(114.2, 9.6);

  const holdColor =
    iuuRegime === 'RED_CARD'
      ? 'var(--brand-crimson)'
      : holdDays > 7
        ? 'var(--brand-brass)'
        : 'var(--brand-teal)';

  const mapColors =
    theme === 'dark'
      ? {
          ocean: '#0d131a',
          graticule: 'rgba(244, 240, 230, 0.06)',
          land: '#1c242e',
          landStroke: '#283340',
          euFill: '#243242',
          vnmFill: '#2ec4a6',
          targetFill: '#e86a4d',
        }
      : {
          ocean: '#ebe6da',
          graticule: 'rgba(16, 42, 67, 0.075)',
          land: '#faf8f2',
          landStroke: '#d6cfc0',
          euFill: '#e3ebf2',
          vnmFill: '#0d6e5b',
          targetFill: '#c84b31',
        };

  return (
    <div className="rounded-xl border border-[var(--border-soft)] overflow-hidden bg-[var(--bg-card)]">
      {/* Map Control Bar */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-soft)] bg-[var(--bg-subtle)]/75 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-3.5 h-3.5 text-[var(--brand-signal)] shrink-0" />
          <span className="font-semibold text-[var(--text-main)]">
            {lang === 'vi' ? 'Hải đồ Lộ trình' : 'Route Chart'}
          </span>
          <span className="font-mono-num text-[11px] text-[var(--text-muted)] truncate">
            {originHub.code} → {destHub.code}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Quick Zoom Focus Presets */}
          <div className="inline-flex rounded-lg bg-[var(--bg-card)] p-0.5 border border-[var(--border-strong)] text-[10px]">
            <button
              type="button"
              onClick={resetView}
              className={cn(
                'cursor-pointer px-2 py-0.5 rounded font-semibold transition-colors',
                zoom <= 1.05 ? 'bg-[var(--brand-ink)] text-[var(--bg-card)]' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              )}
            >
              {lang === 'vi' ? 'Toàn tuyến' : 'Full'}
            </button>
            <button
              type="button"
              onClick={() => applyFocus(3.0, 109.5, 14.5)}
              className="cursor-pointer px-2 py-0.5 rounded font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)]"
              title="Zoom Vietnam, Hoàng Sa & Trường Sa"
            >
              VN &amp; Biển Đông
            </button>
            <button
              type="button"
              onClick={() => applyFocus(2.8, destHub.coord[0], destHub.coord[1])}
              className="cursor-pointer px-2 py-0.5 rounded font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              EU ({destHub.code})
            </button>
          </div>

          {/* Cape vs Suez Switcher */}
          {!isAir && (
            <div className="inline-flex rounded-lg bg-[var(--bg-card)] p-0.5 border border-[var(--border-strong)] text-[10px]">
              <button
                type="button"
                onClick={() => setSeaRouting('CAPE')}
                className={cn(
                  'cursor-pointer px-2 py-0.5 rounded font-semibold transition-colors',
                  seaRouting === 'CAPE' ? 'bg-[var(--brand-signal)] text-white' : 'text-[var(--text-muted)]'
                )}
              >
                {lang === 'vi' ? 'Mũi Hảo Vọng' : 'Cape'}
              </button>
              <button
                type="button"
                onClick={() => setSeaRouting('SUEZ')}
                className={cn(
                  'cursor-pointer px-2 py-0.5 rounded font-semibold transition-colors',
                  seaRouting === 'SUEZ' ? 'bg-[var(--brand-signal)] text-white' : 'text-[var(--text-muted)]'
                )}
              >
                Suez
              </button>
            </div>
          )}

          {/* Zoom +/- Controls */}
          <div className="inline-flex items-center rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)]">
            <button
              type="button"
              onClick={() => stepZoom(0.6)}
              className="cursor-pointer p-1 text-[var(--text-sub)] hover:text-[var(--brand-signal)]"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => stepZoom(-0.6)}
              className="cursor-pointer p-1 text-[var(--text-sub)] hover:text-[var(--brand-signal)] border-l border-[var(--border-soft)]"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="cursor-pointer p-1 text-[var(--text-sub)] hover:text-[var(--brand-signal)] border-l border-[var(--border-soft)]"
              aria-label="Reset zoom"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Zoomable & Pannable SVG Nautical Chart */}
      <div
        className={cn('relative w-full overflow-hidden', zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default')}
        style={{ backgroundColor: mapColors.ocean }}
        onMouseDown={(e) => {
          if (zoom <= 1) return;
          setDragStart({ x: e.clientX, y: e.clientY, cx: center[0], cy: center[1] });
        }}
        onMouseMove={(e) => {
          if (!dragStart) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const dx = ((e.clientX - dragStart.x) / rect.width) * vbW;
          const dy = ((e.clientY - dragStart.y) / rect.height) * vbH;
          const nx = Math.max(vbW / 2, Math.min(W - vbW / 2, dragStart.cx - dx));
          const ny = Math.max(vbH / 2, Math.min(H - vbH / 2, dragStart.cy - dy));
          setCenter([nx, ny]);
        }}
        onMouseUp={() => setDragStart(null)}
        onMouseLeave={() => setDragStart(null)}
      >
        <svg
          viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`Route from ${originHub.name} to ${destHub.name}`}
        >
          {/* Graticule */}
          {[-20, 0, 20, 40, 60].map((lat) => {
            const [, y] = project(0, lat);
            return (
              <g key={`lat-${lat}`}>
                <line x1={0} y1={y} x2={W} y2={y} stroke={mapColors.graticule} strokeWidth={1 * invScale} />
                <text x={vbX + 5 * invScale} y={y - 3 * invScale} fill="var(--text-muted)" opacity="0.65" fontSize={8.5 * invScale} fontFamily="var(--font-mono)">
                  {lat === 0 ? '0° EQ' : lat > 0 ? `${lat}°N` : `${Math.abs(lat)}°S`}
                </text>
              </g>
            );
          })}
          {[0, 20, 40, 60, 80, 100, 120].map((lon) => {
            const [x] = project(lon, 0);
            return (
              <g key={`lon-${lon}`}>
                <line x1={x} y1={0} x2={x} y2={H} stroke={mapColors.graticule} strokeWidth={1 * invScale} />
                <text x={x + 3 * invScale} y={vbY + vbH - 5 * invScale} fill="var(--text-muted)" opacity="0.65" fontSize={8.5 * invScale} fontFamily="var(--font-mono)">
                  {lon === 0 ? '0°' : `${lon}°E`}
                </text>
              </g>
            );
          })}

          {/* Countries */}
          {countryShapes.map((c) => {
            const isVnm = c.id === '704';
            const isTarget = c.id === targetNumId;
            const isEu = EU27_NUM_SET.has(c.id);
            const fill = isTarget
              ? mapColors.targetFill
              : isVnm
                ? mapColors.vnmFill
                : isEu
                  ? mapColors.euFill
                  : mapColors.land;
            return (
              <path
                key={c.id}
                d={c.d}
                fill={fill}
                stroke={mapColors.landStroke}
                strokeWidth={(isTarget || isVnm ? 0.9 : 0.55) * invScale}
              />
            );
          })}

          {/* Quần đảo Hoàng Sa & Trường Sa (Việt Nam) */}
          <g>
            {/* Hoàng Sa (Paracel Islands) */}
            <circle
              cx={hsLabelXY[0]}
              cy={hsLabelXY[1]}
              r={10 * invScale}
              fill="none"
              stroke={mapColors.vnmFill}
              strokeWidth={0.85 * invScale}
              strokeDasharray={`${2.2 * invScale} ${2 * invScale}`}
              opacity="0.7"
            />
            {HOANG_SA_ISLANDS.map(([lon, lat], idx) => {
              const [ix, iy] = project(lon, lat);
              return <circle key={`hs-${idx}`} cx={ix} cy={iy} r={1.6 * invScale} fill={mapColors.vnmFill} />;
            })}
            <text
              x={hsLabelXY[0] + 12 * invScale}
              y={hsLabelXY[1] + 2.5 * invScale}
              fill={mapColors.vnmFill}
              fontSize={7.8 * invScale}
              fontWeight="700"
              fontFamily="var(--font-sans)"
            >
              {lang === 'vi' ? 'QĐ. Hoàng Sa (VN)' : 'Hoang Sa (VN)'}
            </text>

            {/* Trường Sa (Spratly Islands) */}
            <circle
              cx={tsLabelXY[0]}
              cy={tsLabelXY[1]}
              r={14 * invScale}
              fill="none"
              stroke={mapColors.vnmFill}
              strokeWidth={0.85 * invScale}
              strokeDasharray={`${2.2 * invScale} ${2 * invScale}`}
              opacity="0.7"
            />
            {TRUONG_SA_ISLANDS.map(([lon, lat], idx) => {
              const [ix, iy] = project(lon, lat);
              return <circle key={`ts-${idx}`} cx={ix} cy={iy} r={1.6 * invScale} fill={mapColors.vnmFill} />;
            })}
            <text
              x={tsLabelXY[0] + 15 * invScale}
              y={tsLabelXY[1] + 3 * invScale}
              fill={mapColors.vnmFill}
              fontSize={7.8 * invScale}
              fontWeight="700"
              fontFamily="var(--font-sans)"
            >
              {lang === 'vi' ? 'QĐ. Trường Sa (VN)' : 'Truong Sa (VN)'}
            </text>
          </g>

          {/* Alternative Reference Sea Route */}
          {!isAir && altPathD && (
            <path
              d={altPathD}
              fill="none"
              stroke="var(--text-muted)"
              strokeOpacity="0.35"
              strokeWidth={1.35 * invScale}
              strokeDasharray={`${4 * invScale} ${4 * invScale}`}
            />
          )}

          {/* Active Route Shadow & Animated Line */}
          <path
            d={activePathD}
            fill="none"
            stroke={isAir ? 'var(--brand-teal)' : 'var(--brand-signal)'}
            strokeOpacity="0.22"
            strokeWidth={5.5 * invScale}
            strokeLinecap="round"
          />
          <path
            id="activeMaritimePath"
            d={activePathD}
            fill="none"
            stroke={isAir ? 'var(--brand-teal)' : 'var(--brand-signal)'}
            strokeWidth={2.2 * invScale}
            strokeLinecap="round"
            className="animate-sea-route"
          />

          {/* Moving Ship/Plane Marker */}
          <circle r={4 * invScale} fill="var(--brand-ink)" stroke="#ffffff" strokeWidth={1.3 * invScale}>
            <animateMotion dur={isAir ? '5s' : '11s'} repeatCount="indefinite">
              <mpath href="#activeMaritimePath" />
            </animateMotion>
          </circle>

          {/* Landlocked EU Inland Trucking Leg */}
          {capitalXY && (
            <>
              <line
                x1={gatewayXY[0]}
                y1={gatewayXY[1]}
                x2={capitalXY[0]}
                y2={capitalXY[1]}
                stroke="var(--brand-ink)"
                strokeWidth={2.2 * invScale}
                strokeDasharray={`${3 * invScale} ${2.5 * invScale}`}
              />
              <circle cx={capitalXY[0]} cy={capitalXY[1]} r={3.6 * invScale} fill="var(--brand-signal)" stroke="#ffffff" strokeWidth={1.2 * invScale} />
            </>
          )}

          {/* Sea Waypoint Callouts */}
          {!isAir && (
            <>
              <circle cx={sgXY[0]} cy={sgXY[1]} r={3 * invScale} fill="var(--bg-card)" stroke="var(--brand-ink)" strokeWidth={1.4 * invScale} />
              <text x={sgXY[0] - 6 * invScale} y={sgXY[1] + 12 * invScale} textAnchor="end" fill="var(--text-sub)" fontSize={8.5 * invScale} fontWeight="600" fontFamily="var(--font-mono)">
                Singapore
              </text>
              {seaRouting === 'CAPE' ? (
                <g>
                  <circle cx={capeXY[0]} cy={capeXY[1]} r={3 * invScale} fill="var(--brand-signal)" />
                  <text x={capeXY[0] + 7 * invScale} y={capeXY[1] + 3 * invScale} fill="var(--text-sub)" fontSize={8.5 * invScale} fontWeight="600" fontFamily="var(--font-mono)">
                    Cape of Good Hope
                  </text>
                </g>
              ) : (
                <g>
                  <circle cx={suezXY[0]} cy={suezXY[1]} r={3 * invScale} fill="var(--brand-signal)" />
                  <text x={suezXY[0] + 7 * invScale} y={suezXY[1] + 3 * invScale} fill="var(--text-sub)" fontSize={8.5 * invScale} fontWeight="600" fontFamily="var(--font-mono)">
                    Suez Canal
                  </text>
                </g>
              )}
            </>
          )}

          {/* Origin Marker (VN Port / Airport) */}
          <g>
            <circle cx={originXY[0]} cy={originXY[1]} r={8.5 * invScale} fill="var(--brand-teal)" opacity="0.22" />
            <circle cx={originXY[0]} cy={originXY[1]} r={4.2 * invScale} fill="var(--brand-teal)" stroke="#ffffff" strokeWidth={1.4 * invScale} />
            <rect
              x={originXY[0] - 64 * invScale}
              y={originXY[1] - 22 * invScale}
              width={56 * invScale}
              height={15 * invScale}
              rx={3.5 * invScale}
              fill="var(--brand-ink)"
              opacity="0.93"
            />
            <text
              x={originXY[0] - 36 * invScale}
              y={originXY[1] - 11.5 * invScale}
              textAnchor="middle"
              fill="var(--bg-card)"
              fontSize={8.5 * invScale}
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {originHub.code}
            </text>
          </g>

          {/* EU Destination Port / Airport Marker */}
          <g>
            <circle cx={gatewayXY[0]} cy={gatewayXY[1]} r={10 * invScale} fill={holdColor} opacity="0.22" />
            <circle cx={gatewayXY[0]} cy={gatewayXY[1]} r={4.5 * invScale} fill={holdColor} stroke="#ffffff" strokeWidth={1.4 * invScale} />
            <rect
              x={Math.max(4, gatewayXY[0] - 38 * invScale)}
              y={Math.max(4, gatewayXY[1] - 24 * invScale)}
              width={78 * invScale}
              height={16 * invScale}
              rx={3.5 * invScale}
              fill={holdColor}
            />
            <text
              x={Math.max(43, gatewayXY[0] + 1 * invScale)}
              y={Math.max(15, gatewayXY[1] - 13 * invScale)}
              textAnchor="middle"
              fill="#ffffff"
              fontSize={8.5 * invScale}
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {destHub.code}
            </text>
          </g>
        </svg>

        {/* Zoom indicator pill when zoomed in */}
        {zoom > 1.05 && (
          <div className="absolute bottom-11 right-3 rounded-md bg-[var(--bg-card)]/90 border border-[var(--border-strong)] px-2 py-0.5 font-mono-num text-[10px] text-[var(--text-sub)] shadow-xs">
            {zoom.toFixed(1)}x • {lang === 'vi' ? 'Kéo để di chuyển' : 'Drag to pan'}
          </div>
        )}

        {/* Bottom Telemetry Legend */}
        <div className="px-3.5 py-2 border-t border-[var(--border-soft)] bg-[var(--bg-card)]/95 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-3 text-[var(--text-sub)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-teal)]" />
              {originHub.name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-signal)]" />
              {destHub.name}
            </span>
          </div>

          <div className="font-mono-num font-semibold text-[var(--text-main)] inline-flex items-center gap-1.5">
            {isAir ? (
              <>
                <Plane className="w-3.5 h-3.5 text-[var(--brand-teal)]" />
                ~9,800 km Air
              </>
            ) : (
              <>
                <Ship className="w-3.5 h-3.5 text-[var(--brand-signal)]" />
                ~{activeSea.distanceNm.toLocaleString()} nm
                {seaRouting === 'CAPE' && (
                  <span className="text-[var(--text-muted)] font-normal">
                    (+{(capeRoute.distanceNm - suezRoute.distanceNm).toLocaleString()} nm vs Suez)
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
