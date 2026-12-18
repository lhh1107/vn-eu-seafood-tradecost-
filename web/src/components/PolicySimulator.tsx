import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Fish, RotateCcw, ArrowRightLeft, Activity, Globe2, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  Legend,
  LabelList,
} from 'recharts';
import ver4Data from '../data/ver4_model_data.json';
import { runNestedGeSimulation, type GeParams, type GeScenarioId } from '../lib/geSolver';
import { COPY, type Lang } from '../lib/i18n';
import { cn, formatNum, formatPct } from '../lib/utils';
import { Badge, getChartPalette, SectionTitle, type ThemeMode } from './ui/Primitives';
import { BlurFade, MagicCard, NumberTicker } from './ui/MagicEffects';

const DEFAULT_GE: GeParams = {
  scenario: 3,
  theta: 3.555,
  etaS: 1.0,
  sVnm: 0.5705,
  lwe: 2.1,
};

const REGION_LABELS_VI: Record<string, string> = {
  VNM: 'VN (Nội địa)',
  EU27: 'EU27',
  CHN: 'Trung Quốc',
  USA: 'Mỹ',
  JPN: 'Nhật Bản',
  IDN: 'Indonesia',
  THA: 'Thái Lan',
  NOR: 'Na Uy',
  ROW: 'Phần còn lại',
};

const REGION_LABELS_EN: Record<string, string> = {
  VNM: 'VNM (Dom.)',
  EU27: 'EU27',
  CHN: 'China',
  USA: 'USA',
  JPN: 'Japan',
  IDN: 'Indonesia',
  THA: 'Thailand',
  NOR: 'Norway',
  ROW: 'ROW',
};

export function PolicySimulator({ lang, theme }: { lang: Lang; theme: ThemeMode }) {
  const t = COPY[lang];
  const palette = getChartPalette(theme);
  const [params, setParams] = useState<GeParams>(DEFAULT_GE);
  const [chartTab, setChartTab] = useState<'ge' | 'msy' | 'event' | 'deflection'>('ge');
  const [zoomMsyAxis, setZoomMsyAxis] = useState(true);

  const ge = useMemo(() => runNestedGeSimulation(params), [params]);

  const regionNames = lang === 'vi' ? REGION_LABELS_VI : REGION_LABELS_EN;

  // Live 9-Region Trade Reallocation (Δ $M) comparing TAC (η=0) vs Active η_s
  const geTradeDeltaData = useMemo(() => {
    const order = ['EU27', 'VNM', 'ROW', 'USA', 'JPN', 'THA', 'CHN'];
    const tacMap = new Map(ge.tacRegime.exportsByPartner.map((r) => [r.region, r]));
    const actMap = new Map(ge.activeRegime.exportsByPartner.map((r) => [r.region, r]));
    return order.map((code) => ({
      code,
      label: regionNames[code] ?? code,
      tacDelta: Number((tacMap.get(code)?.deltaMusd ?? 0).toFixed(2)),
      activeDelta: Number((actMap.get(code)?.deltaMusd ?? 0).toFixed(2)),
    }));
  }, [ge, regionNames]);

  // Live Regional Sectoral Welfare (Δ%) comparing TAC (η=0) vs Active η_s
  const geWelfareData = useMemo(() => {
    const order = ['VNM', 'EU27', 'USA', 'JPN', 'CHN', 'THA', 'IDN', 'NOR'];
    const tacMap = new Map(ge.tacRegime.welfareByRegion.map((r) => [r.region, r]));
    const actMap = new Map(ge.activeRegime.welfareByRegion.map((r) => [r.region, r]));
    return order.map((code) => ({
      code,
      label: code === 'VNM' ? 'VNM' : (regionNames[code] ?? code),
      tacWelfare: Number((tacMap.get(code)?.sectorPct ?? 0).toFixed(4)),
      activeWelfare: Number((actMap.get(code)?.sectorPct ?? 0).toFixed(4)),
    }));
  }, [ge, regionNames]);

  // Live MSY Total Catch Bar Chart (4 bars: Baseline, Binding TAC, Net GE Fleet, EU Upper Bound)
  const msyChartData = useMemo(
    () => [
      {
        id: 'base',
        name: lang === 'vi' ? 'Nền 2023' : '2023 Base',
        catchMt: 3.644,
        color: '#6c7782',
      },
      {
        id: 'tac',
        name: lang === 'vi' ? 'TAC (η=0)' : 'TAC (η=0)',
        catchMt: Number(ge.tacRegime.totalCatchMt.toFixed(3)),
        color: palette.teal,
      },
      {
        id: 'net',
        name: lang === 'vi' ? `Ròng GE (η=${params.etaS.toFixed(1)})` : `Net GE (η=${params.etaS.toFixed(1)})`,
        catchMt: Number(ge.activeRegime.netFleetTotalCatchMt.toFixed(3)),
        color: ge.activeRegime.netFleetTotalCatchMt > 3.644 ? palette.brass : palette.ink,
      },
      {
        id: 'upper',
        name: lang === 'vi' ? 'Biên trên EU' : 'EU Upper',
        catchMt: Number(ge.activeRegime.totalCatchMt.toFixed(3)),
        color: ge.activeRegime.totalCatchMt > 3.644 ? palette.crimson : palette.ink,
      },
    ],
    [ge, params.etaS, lang, palette]
  );

  // Live Incremental Catch Delta Chart (thousands of tonnes — visibly responds to LWE, η_s, θ, s_VNM, Scenario)
  const msyDeltaKtData = useMemo(
    () => [
      {
        id: 'tac',
        name: lang === 'vi' ? 'TAC chặt (η=0)' : 'Binding TAC (η=0)',
        kt: 0,
        color: palette.teal,
      },
      {
        id: 'net',
        name: lang === 'vi' ? `Mở rộng ròng (η=${params.etaS.toFixed(1)})` : `Net Fleet (η=${params.etaS.toFixed(1)})`,
        kt: Number((ge.activeRegime.netFleetCatchTonnes / 1000).toFixed(1)),
        color: ge.activeRegime.netFleetCatchTonnes >= 0 ? palette.brass : palette.teal,
      },
      {
        id: 'upper',
        name: lang === 'vi' ? 'Biên trên EU (Panel B)' : 'EU Upper (Panel B)',
        kt: Number((ge.activeRegime.incrementalCatchTonnes / 1000).toFixed(1)),
        color: ge.activeRegime.incrementalCatchTonnes >= 0 ? palette.crimson : palette.ink,
      },
    ],
    [ge, params.etaS, lang, palette]
  );

  const msyYDomain = useMemo<[number, number]>(() => {
    const vals = msyChartData.map((d) => d.catchMt);
    const maxV = Math.max(3.95, ...vals) + 0.08;
    const minV = zoomMsyAxis ? Math.min(2.2, ...vals) - 0.1 : 0;
    return [Number(minV.toFixed(2)), Number(maxV.toFixed(2))];
  }, [msyChartData, zoomMsyAxis]);

  const msyDeltaDomain = useMemo<[number, number]>(() => {
    const vals = msyDeltaKtData.map((d) => d.kt);
    const maxV = Math.max(170, ...vals.map((v) => v + 25));
    const minV = Math.min(0, ...vals.map((v) => v - 20));
    return [Math.floor(minV / 10) * 10, Math.ceil(maxV / 10) * 10];
  }, [msyDeltaKtData]);

  const eventStudyData = useMemo(
    () =>
      ver4Data.event_study.map((r) => ({
        year: String(r.year),
        coef: r.coef,
        ciBand: [r.ci_low, r.ci_high],
      })),
    []
  );

  const deflectionData = useMemo(
    () =>
      ver4Data.deflection_results.map((d) => ({
        market: d.market,
        coef: d.coef,
        color: d.coef > 0.1 ? palette.teal : d.code === 'EU27' ? palette.crimson : d.coef < -0.2 ? palette.brass : '#6c7782',
      })),
    [palette]
  );

  const tooltipStyle = {
    backgroundColor: palette.tooltipBg,
    border: `1px solid ${palette.tooltipBorder}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: palette.tooltipText,
  };

  return (
    <div className="space-y-6">
      {/* Editorial Research Banner */}
      <MagicCard beam>
        <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <Badge tone="signal" className="mb-2">
              Ver4 Econometric Engine • 900,456 BACI obs • 9-Region GE
            </Badge>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[var(--text-main)]">{t.policyHeroTitle}</h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">{t.policyHeroSub}</p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="editorial-subtle rounded-xl px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">AVE IUU</div>
              <div className="text-lg font-bold text-[var(--brand-brass)]">
                <NumberTicker value={ge.aveOverallPct} prefix="+" suffix="%" decimals={2} />
              </div>
            </div>
            <div className="editorial-subtle rounded-xl px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">2017–23 Loss</div>
              <div className="font-mono-num text-lg font-bold text-[var(--brand-crimson)]">$930.3M</div>
            </div>
            <div className="editorial-subtle rounded-xl px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Forgone EVFTA</div>
              <div className="font-mono-num text-lg font-bold text-[var(--brand-ink)]">$129.5M</div>
            </div>
          </div>
        </div>
      </MagicCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls (4 cols) */}
        <MagicCard className="lg:col-span-4 p-5 sm:p-6">
          <div className="space-y-5">
            <SectionTitle
              eyebrow="Exact Hat Algebra"
              title={t.geControlsTitle}
              right={
                <button
                  type="button"
                  onClick={() => setParams(DEFAULT_GE)}
                  className="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--brand-signal)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              }
            />

            <div className="space-y-2">
              {(
                [
                  { id: 1 as GeScenarioId, label: t.geSc1, active: 'bg-[var(--brand-ink)] text-[var(--bg-card)] border-transparent' },
                  { id: 2 as GeScenarioId, label: t.geSc2, active: 'bg-[var(--brand-crimson)] text-white border-transparent' },
                  { id: 3 as GeScenarioId, label: t.geSc3, active: 'bg-[var(--brand-teal)] text-white border-transparent' },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setParams((p) => ({ ...p, scenario: sc.id }))}
                  className={cn(
                    'cursor-pointer w-full text-left rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all',
                    params.scenario === sc.id
                      ? sc.active
                      : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="space-y-4 pt-3 border-t border-[var(--border-soft)]">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-sub)]">{t.geEta}</span>
                  <span className="font-mono-num font-bold text-[var(--brand-signal)]">{params.etaS.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={params.etaS}
                  onChange={(e) => setParams((p) => ({ ...p, etaS: Number(e.target.value) }))}
                  className="maritime-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-sub)]">{t.geTheta}</span>
                  <span className="font-mono-num font-bold text-[var(--text-main)]">{params.theta.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={3.0}
                  max={5.0}
                  step={0.05}
                  value={params.theta}
                  onChange={(e) => setParams((p) => ({ ...p, theta: Number(e.target.value) }))}
                  className="maritime-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-sub)]">{t.geSvnm}</span>
                  <span className="font-mono-num font-bold text-[var(--brand-teal)]">{params.sVnm.toFixed(4)}</span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={0.70}
                  step={0.005}
                  value={params.sVnm}
                  onChange={(e) => setParams((p) => ({ ...p, sVnm: Number(e.target.value) }))}
                  className="maritime-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-sub)]">{t.geLwe}</span>
                  <span className="font-mono-num font-bold text-[var(--text-main)]">{params.lwe.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={1.8}
                  max={2.4}
                  step={0.05}
                  value={params.lwe}
                  onChange={(e) => setParams((p) => ({ ...p, lwe: Number(e.target.value) }))}
                  className="maritime-slider w-full"
                />
              </div>
            </div>

            <div className="editorial-subtle rounded-xl p-3 text-xs space-y-1">
              <div className="font-semibold text-[var(--text-main)]">
                {lang === 'vi' ? 'AVE theo loài (tại θ đang chọn)' : 'Species AVEs (at active θ)'}
              </div>
              <div className="flex justify-between font-mono-num text-[var(--text-sub)]">
                <span>{lang === 'vi' ? 'Cá ngừ' : 'Tuna'}</span>
                <span className="font-semibold text-[var(--brand-brass)]">+{ge.aveTunaPct.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between font-mono-num text-[var(--text-sub)]">
                <span>{lang === 'vi' ? 'Cua biển' : 'Crabs'}</span>
                <span className="font-semibold text-[var(--brand-brass)]">+{ge.aveCrabPct.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between font-mono-num text-[var(--text-sub)]">
                <span>{lang === 'vi' ? 'Mực & Bạch tuộc' : 'Cephalopods'}</span>
                <span className="font-semibold text-[var(--brand-teal)]">+{ge.aveCephPct.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </MagicCard>

        {/* Results & Charts (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MagicCard className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {lang === 'vi' ? 'XK EU27 (TAC η=0)' : 'EU27 (TAC η=0)'}
              </div>
              <div className="text-xl font-bold text-[var(--brand-teal)] mt-1">
                <NumberTicker value={ge.tacRegime.vnmEuNew} prefix="$" suffix="M" decimals={2} />
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                {formatPct(ge.tacRegime.tradeGrowthPct, 1, true)}
              </div>
            </MagicCard>
            <MagicCard className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {lang === 'vi' ? `XK EU27 (η=${params.etaS.toFixed(1)})` : `EU27 (η=${params.etaS.toFixed(1)})`}
              </div>
              <div className="text-xl font-bold text-[var(--text-main)] mt-1">
                <NumberTicker value={ge.activeRegime.vnmEuNew} prefix="$" suffix="M" decimals={2} />
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                {formatPct(ge.activeRegime.tradeGrowthPct, 1, true)}
              </div>
            </MagicCard>
            <MagicCard className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {lang === 'vi' ? `Phúc lợi VN (η=${params.etaS.toFixed(1)})` : `VNM Welfare (η=${params.etaS.toFixed(1)})`}
              </div>
              <div className="text-xl font-bold text-[var(--brand-teal)] mt-1">
                <NumberTicker value={ge.activeRegime.vnmWelfareSectorPct} suffix="%" decimals={4} />
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                TAC η=0: {formatPct(ge.tacRegime.vnmWelfareSectorPct, 4, true)}
              </div>
            </MagicCard>
            <MagicCard className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {lang === 'vi' ? `Phúc lợi EU27 (η=${params.etaS.toFixed(1)})` : `EU27 Welfare (η=${params.etaS.toFixed(1)})`}
              </div>
              <div className="text-xl font-bold text-[var(--brand-signal)] mt-1">
                <NumberTicker value={ge.activeRegime.eu27WelfareSectorPct} suffix="%" decimals={4} />
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                USA: {formatPct(ge.activeRegime.usaWelfareSectorPct, 4, true)}
              </div>
            </MagicCard>
          </div>

          <MagicCard className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[var(--border-soft)]">
              <div className="relative inline-flex flex-wrap rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-soft)] gap-0.5">
                {[
                  { id: 'ge' as const, vi: 'Mô phỏng GE 9 Khu vực', en: '9-Region GE Live', icon: <Globe2 className="w-3.5 h-3.5" /> },
                  { id: 'msy' as const, vi: 'Ngưỡng sinh học MSY', en: 'MSY Boundaries', icon: <Fish className="w-3.5 h-3.5" /> },
                  { id: 'event' as const, vi: 'Event Study (Lịch sử)', en: 'Event Study (Hist.)', icon: <Activity className="w-3.5 h-3.5" /> },
                  { id: 'deflection' as const, vi: 'Chuyển hướng (Lịch sử)', en: 'Deflection (Hist.)', icon: <ArrowRightLeft className="w-3.5 h-3.5" /> },
                ].map((tb) => {
                  const active = chartTab === tb.id;
                  return (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => setChartTab(tb.id)}
                      className={cn(
                        'cursor-pointer relative z-10 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                        active ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="policyChartTab"
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 -z-10 rounded-lg bg-[var(--bg-card)] shadow-xs border border-[var(--border-soft)]"
                        />
                      )}
                      {tb.icon}
                      {lang === 'vi' ? tb.vi : tb.en}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                {ge.activeRegime.iterations} iters • ŵ_VN={ge.activeRegime.wHatVnm.toFixed(4)}
              </span>
            </div>

            <AnimatePresence mode="wait">
              {chartTab === 'ge' && (
                <BlurFade key="ge" className="space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          {lang === 'vi'
                            ? 'Thay đổi dòng thương mại VN theo thị trường (Δ triệu USD)'
                            : 'Vietnam Trade Reallocation by Market (Δ $M)'}
                        </div>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={geTradeDeltaData} margin={{ top: 10, right: 12, left: -4, bottom: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                            <XAxis dataKey="label" stroke={palette.axis} fontSize={10} interval={0} angle={-15} textAnchor="end" height={42} />
                            <YAxis stroke={palette.axis} fontSize={10} tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}M`} />
                            <ReferenceLine y={0} stroke={palette.axis} />
                            <Tooltip
                              contentStyle={tooltipStyle}
                              formatter={(v: number, name: string) => [`${v >= 0 ? '+' : ''}$${v.toFixed(2)}M`, name]}
                            />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                            <Bar
                              dataKey="tacDelta"
                              name={lang === 'vi' ? 'TAC chặt (η=0)' : 'Binding TAC (η=0)'}
                              fill={palette.teal}
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={false}
                            />
                            <Bar
                              dataKey="activeDelta"
                              name={lang === 'vi' ? `Đội tàu (η=${params.etaS.toFixed(1)})` : `Elastic (η=${params.etaS.toFixed(1)})`}
                              fill={palette.signal}
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={false}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          {lang === 'vi'
                            ? 'Tác động Phúc lợi ngành theo Khu vực (Δ%)'
                            : 'Sectoral Welfare Impact by Region (Δ%)'}
                        </div>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={geWelfareData} margin={{ top: 10, right: 12, left: -4, bottom: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                            <XAxis dataKey="label" stroke={palette.axis} fontSize={10} interval={0} angle={-15} textAnchor="end" height={42} />
                            <YAxis stroke={palette.axis} fontSize={10} tickFormatter={(v) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`} />
                            <ReferenceLine y={0} stroke={palette.axis} />
                            <Tooltip
                              contentStyle={tooltipStyle}
                              formatter={(v: number, name: string) => [`${v >= 0 ? '+' : ''}${v.toFixed(4)}%`, name]}
                            />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                            <Bar
                              dataKey="tacWelfare"
                              name={lang === 'vi' ? 'TAC chặt (η=0)' : 'Binding TAC (η=0)'}
                              fill={palette.teal}
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={false}
                            />
                            <Bar
                              dataKey="activeWelfare"
                              name={lang === 'vi' ? `Đội tàu (η=${params.etaS.toFixed(1)})` : `Elastic (η=${params.etaS.toFixed(1)})`}
                              fill={palette.brass}
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={false}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {lang === 'vi'
                      ? `Tái phân bổ ngoài EU27 (TAC η=0 vs η=${params.etaS.toFixed(1)}): ${ge.tacRegime.nonEuReallocMusd >= 0 ? '+' : ''}$${ge.tacRegime.nonEuReallocMusd.toFixed(1)}M vs ${ge.activeRegime.nonEuReallocMusd >= 0 ? '+' : ''}$${ge.activeRegime.nonEuReallocMusd.toFixed(1)}M. Kéo bất kỳ thanh trượt nào (η_s, θ, s_VNM) hoặc đổi Kịch bản 1/2/3 để quan sát cân bằng 9 khu vực dịch chuyển theo thời gian thực.`
                      : `Non-EU27 reallocation (TAC η=0 vs η=${params.etaS.toFixed(1)}): ${ge.tacRegime.nonEuReallocMusd >= 0 ? '+' : ''}$${ge.tacRegime.nonEuReallocMusd.toFixed(1)}M vs ${ge.activeRegime.nonEuReallocMusd >= 0 ? '+' : ''}$${ge.activeRegime.nonEuReallocMusd.toFixed(1)}M. Adjust any slider (η_s, θ, s_VNM) or switch scenarios to inspect live 9-region GE responses.`}
                  </p>
                </BlurFade>
              )}

              {chartTab === 'msy' && (
                <BlurFade key="msy" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[var(--text-sub)]">
                      {lang === 'vi'
                        ? `Biên trên EU (Panel B): ${ge.activeRegime.incrementalCatchTonnes >= 0 ? '+' : ''}${formatNum(ge.activeRegime.incrementalCatchTonnes, 0)} tấn → ${ge.activeRegime.totalCatchMt.toFixed(3)}M tấn (${ge.activeRegime.pctBioMsyMean.toFixed(1)}% Bio-MSY) | Mở rộng ròng GE (ŵ^η): ${ge.activeRegime.netFleetCatchTonnes >= 0 ? '+' : ''}${formatNum(ge.activeRegime.netFleetCatchTonnes, 0)} tấn.`
                        : `EU Upper Bound (Panel B): ${ge.activeRegime.incrementalCatchTonnes >= 0 ? '+' : ''}${formatNum(ge.activeRegime.incrementalCatchTonnes, 0)} t → ${ge.activeRegime.totalCatchMt.toFixed(3)}M t (${ge.activeRegime.pctBioMsyMean.toFixed(1)}% Bio-MSY) | Net GE Fleet (ŵ^η): ${ge.activeRegime.netFleetCatchTonnes >= 0 ? '+' : ''}${formatNum(ge.activeRegime.netFleetCatchTonnes, 0)} t.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setZoomMsyAxis((z) => !z)}
                      className="cursor-pointer rounded-lg border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-sub)] hover:border-[var(--border-strong)]"
                    >
                      {zoomMsyAxis
                        ? lang === 'vi' ? 'Trục Y: Phóng to (2.1M–4.0M)' : 'Y-Axis: Zoomed (2.1M–4.0M)'
                        : lang === 'vi' ? 'Trục Y: Đầy đủ (0–4.1M)' : 'Y-Axis: Full (0–4.1M)'}
                    </button>
                  </div>

                  {/* Clean non-clipped threshold legend */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-num">
                    <span className="inline-flex items-center gap-1.5 text-[var(--brand-crimson)]">
                      <span className="inline-block w-4 border-t-2 border-dashed border-[var(--brand-crimson)]" />
                      Bio-MSY: 2.45M t
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--brand-brass)]">
                      <span className="inline-block w-4 border-t-2 border-dashed border-[var(--brand-brass)]" />
                      2030 TAC: 2.80M t
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--brand-ink)]">
                      <span className="inline-block w-4 border-t-2 border-dotted border-[var(--brand-ink)]" />
                      Peak Cap: 3.80M t
                    </span>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    <div className="xl:col-span-7">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                        {lang === 'vi' ? 'Tổng sản lượng khai thác (triệu tấn LWE)' : 'Total Marine Catch (Million tonnes LWE)'}
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={msyChartData} margin={{ top: 22, right: 16, left: 0, bottom: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                            <XAxis dataKey="name" stroke={palette.axis} fontSize={10} interval={0} />
                            <YAxis domain={msyYDomain} stroke={palette.axis} fontSize={10} unit="M" />
                            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v.toFixed(3)}M t`]} />
                            <ReferenceLine y={2.45} stroke={palette.crimson} strokeDasharray="4 4" label={{ value: '2.45M', fill: palette.crimson, fontSize: 10, position: 'insideTopLeft' }} />
                            <ReferenceLine y={2.80} stroke={palette.brass} strokeDasharray="4 4" label={{ value: '2.80M', fill: palette.brass, fontSize: 10, position: 'insideTopLeft' }} />
                            <ReferenceLine y={3.80} stroke={palette.ink} strokeDasharray="3 3" label={{ value: '3.80M', fill: palette.ink, fontSize: 10, position: 'insideTopLeft' }} />
                            <Bar dataKey="catchMt" radius={[6, 6, 0, 0]} barSize={44} isAnimationActive={false}>
                              {msyChartData.map((d) => (
                                <Cell key={d.id} fill={d.color} />
                              ))}
                              <LabelList
                                dataKey="catchMt"
                                position="top"
                                formatter={(v: number) => `${v.toFixed(3)}M`}
                                style={{ fill: palette.axis, fontSize: 10, fontWeight: 600 }}
                              />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-5">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                        {lang === 'vi' ? 'Khai thác tăng thêm Δ (nghìn tấn LWE)' : 'Incremental Harvest Δ (thousand tonnes LWE)'}
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={msyDeltaKtData} margin={{ top: 22, right: 16, left: -4, bottom: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                            <XAxis dataKey="name" stroke={palette.axis} fontSize={10} interval={0} />
                            <YAxis domain={msyDeltaDomain} stroke={palette.axis} fontSize={10} tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}k`} />
                            <ReferenceLine y={0} stroke={palette.axis} />
                            <ReferenceLine
                              y={156}
                              stroke={palette.ink}
                              strokeDasharray="3 3"
                              label={{ value: lang === 'vi' ? 'Trần +156k t' : 'Cap +156k t', fill: palette.ink, fontSize: 10, position: 'insideTopLeft' }}
                            />
                            <Tooltip
                              contentStyle={tooltipStyle}
                              formatter={(v: number) => [`${v >= 0 ? '+' : ''}${v.toFixed(1)}k t (${(v * 1000).toLocaleString()} t)`]}
                            />
                            <Bar dataKey="kt" radius={[6, 6, 0, 0]} barSize={42} isAnimationActive={false}>
                              {msyDeltaKtData.map((d) => (
                                <Cell key={d.id} fill={d.color} />
                              ))}
                              <LabelList
                                dataKey="kt"
                                position="top"
                                formatter={(v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}k`}
                                style={{ fill: palette.axis, fontSize: 10, fontWeight: 600 }}
                              />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </BlurFade>
              )}

              {chartTab === 'event' && (
                <BlurFade key="event" className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-muted)]">
                    <Info className="w-3.5 h-3.5 text-[var(--brand-signal)] shrink-0" />
                    {lang === 'vi'
                      ? 'Dữ liệu thực nghiệm lịch sử BACI 2012–2023 (cố định từ nghiên cứu Ver4). Chuyển sang tab "Mô phỏng GE 9 Khu vực" hoặc "Ngưỡng sinh học MSY" để xem biểu đồ thay đổi theo thanh trượt.'
                      : 'Fixed historical empirical BACI estimates (2012–2023 from Ver4). Switch to "9-Region GE Live" or "MSY Boundaries" for live slider responses.'}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-main)] mb-2">{t.eventStudyTitle}</div>
                      <div className="h-60 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={eventStudyData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
                            <XAxis dataKey="year" stroke={palette.axis} fontSize={10} />
                            <YAxis stroke={palette.axis} fontSize={10} domain={[-1.6, 0.5]} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <ReferenceLine y={0} stroke={palette.axis} />
                            <ReferenceLine x="2017" stroke={palette.brass} strokeDasharray="4 4" />
                            <ReferenceLine x="2020" stroke={palette.teal} strokeDasharray="4 4" />
                            <Area type="monotone" dataKey="ciBand" fill={palette.signal} fillOpacity={0.14} stroke="none" name="95% CI" />
                            <Line type="monotone" dataKey="coef" stroke={palette.signal} strokeWidth={2.5} dot={{ r: 3.5 }} name="Coef" />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-main)] mb-2">{t.counterfactualTitle}</div>
                      <div className="h-60 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={ver4Data.table3_counterfactual} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
                            <XAxis dataKey="year" stroke={palette.axis} fontSize={10} />
                            <YAxis stroke={palette.axis} fontSize={10} unit="M" />
                            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toFixed(1)}M`]} />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                            <Area type="monotone" dataKey="cf_dynamic" fill={palette.signal} fillOpacity={0.12} stroke={palette.signal} strokeDasharray="4 4" strokeWidth={2} name={lang === 'vi' ? 'Không Thẻ Vàng' : 'Counterfactual'} />
                            <Line type="monotone" dataKey="actual_wild" stroke={palette.ink} strokeWidth={2.5} dot={{ r: 3 }} name={lang === 'vi' ? 'Thực tế' : 'Observed'} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </BlurFade>
              )}

              {chartTab === 'deflection' && (
                <BlurFade key="deflection" className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-muted)]">
                    <Info className="w-3.5 h-3.5 text-[var(--brand-signal)] shrink-0" />
                    {lang === 'vi'
                      ? 'Kết quả hồi quy PPML-DDD lịch sử (cố định từ Bảng 4A Ver4). Dùng tab "Mô phỏng GE 9 Khu vực" để xem tái phân bổ thương mại động theo tham số.'
                      : 'Fixed historical PPML-DDD regression estimates (Ver4 Table 4A). Use "9-Region GE Live" for dynamic trade reallocation.'}
                  </div>
                  <p className="text-xs text-[var(--text-sub)]">
                    {lang === 'vi'
                      ? 'Mỹ (SIMP), Nhật (CDS), Hàn Quốc chặn dòng hàng không đạt chuẩn truy xuất; sản lượng dư dồn về Trung Quốc & Hồng Kông (+0.4745, kiểm định bất đối xứng p < 0.05).'
                      : 'US SIMP, Japan CDS, and Korea blocked displaced catch; surplus supply shifted to China & Hong Kong (+0.4745, asymmetry Wald p < 0.05).'}
                  </p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={deflectionData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                        <XAxis dataKey="market" stroke={palette.axis} fontSize={11} />
                        <YAxis stroke={palette.axis} fontSize={11} />
                        <ReferenceLine y={0} stroke={palette.axis} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v.toFixed(4), 'PPML-DDD']} />
                        <Bar dataKey="coef" radius={[6, 6, 0, 0]} barSize={44}>
                          {deflectionData.map((d) => (
                            <Cell key={d.market} fill={d.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </BlurFade>
              )}
            </AnimatePresence>
          </MagicCard>
        </div>
      </div>
    </div>
  );
}
