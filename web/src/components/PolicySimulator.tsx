import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Fish, RotateCcw, ArrowRightLeft, Activity } from 'lucide-react';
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

export function PolicySimulator({ lang, theme }: { lang: Lang; theme: ThemeMode }) {
  const t = COPY[lang];
  const palette = getChartPalette(theme);
  const [params, setParams] = useState<GeParams>(DEFAULT_GE);
  const [chartTab, setChartTab] = useState<'msy' | 'event' | 'deflection'>('msy');

  const ge = useMemo(() => runNestedGeSimulation(params), [params]);

  const msyChartData = useMemo(
    () => [
      { name: lang === 'vi' ? 'Nền 2023 (GSO)' : '2023 Baseline', catchMt: 3.644, color: '#6c7782' },
      { name: lang === 'vi' ? 'TAC chặt (η=0)' : 'Binding TAC (η=0)', catchMt: Number(ge.tacRegime.totalCatchMt.toFixed(3)), color: palette.teal },
      {
        name: lang === 'vi' ? `Đội tàu (η=${params.etaS.toFixed(1)})` : `Elastic (η=${params.etaS.toFixed(1)})`,
        catchMt: Number(ge.activeRegime.totalCatchMt.toFixed(3)),
        color: ge.activeRegime.totalCatchMt > 3.644 ? palette.crimson : palette.ink,
      },
    ],
    [ge, params.etaS, lang, palette]
  );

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
                {lang === 'vi' ? 'Phúc lợi VN (TAC)' : 'VNM Welfare (TAC)'}
              </div>
              <div className="text-xl font-bold text-[var(--brand-teal)] mt-1">
                <NumberTicker value={ge.tacRegime.vnmWelfareSectorPct} suffix="%" decimals={4} />
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                vs η={params.etaS.toFixed(1)}: {formatPct(ge.activeRegime.vnmWelfareSectorPct, 4, true)}
              </div>
            </MagicCard>
            <MagicCard className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {lang === 'vi' ? 'Phúc lợi EU27' : 'EU27 Welfare'}
              </div>
              <div className="text-xl font-bold text-[var(--brand-signal)] mt-1">
                <NumberTicker value={ge.tacRegime.eu27WelfareSectorPct} suffix="%" decimals={4} />
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                USA: {formatPct(ge.tacRegime.usaWelfareSectorPct, 4, true)}
              </div>
            </MagicCard>
          </div>

          <MagicCard className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[var(--border-soft)]">
              <div className="relative inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-soft)]">
                {[
                  { id: 'msy' as const, vi: 'Ngưỡng sinh học MSY', en: 'MSY Boundaries', icon: <Fish className="w-3.5 h-3.5" /> },
                  { id: 'event' as const, vi: 'Event Study & Tổn thất', en: 'Event Study & Losses', icon: <Activity className="w-3.5 h-3.5" /> },
                  { id: 'deflection' as const, vi: 'Chuyển hướng', en: 'Deflection', icon: <ArrowRightLeft className="w-3.5 h-3.5" /> },
                ].map((tb) => {
                  const active = chartTab === tb.id;
                  return (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => setChartTab(tb.id)}
                      className={cn(
                        'cursor-pointer relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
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
                {ge.activeRegime.iterations} iters • tol 1e-9
              </span>
            </div>

            <AnimatePresence mode="wait">
              {chartTab === 'msy' && (
                <BlurFade key="msy" className="space-y-4">
                  <p className="text-xs text-[var(--text-sub)]">
                    {lang === 'vi'
                      ? `Khai thác tăng thêm ở Chế độ B: ${ge.activeRegime.incrementalCatchTonnes >= 0 ? '+' : ''}${formatNum(ge.activeRegime.incrementalCatchTonnes, 0)} tấn → Tổng ${ge.activeRegime.totalCatchMt.toFixed(3)}M tấn (${ge.activeRegime.pctBioMsyMean.toFixed(1)}% MSY sinh học 2.45M tấn).`
                      : `Regime B incremental harvest: ${ge.activeRegime.incrementalCatchTonnes >= 0 ? '+' : ''}${formatNum(ge.activeRegime.incrementalCatchTonnes, 0)} t → Total ${ge.activeRegime.totalCatchMt.toFixed(3)}M t (${ge.activeRegime.pctBioMsyMean.toFixed(1)}% of 2.45M t Bio-MSY).`}
                  </p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={msyChartData} margin={{ top: 18, right: 20, left: 0, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                        <XAxis dataKey="name" stroke={palette.axis} fontSize={11} />
                        <YAxis domain={[0, 4.1]} stroke={palette.axis} fontSize={11} unit="M t" />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v.toFixed(3)}M t`]} />
                        <ReferenceLine y={2.45} stroke={palette.crimson} strokeDasharray="4 4" label={{ value: 'Bio-MSY (2.45M)', fill: palette.crimson, fontSize: 10, position: 'insideTopRight' }} />
                        <ReferenceLine y={2.80} stroke={palette.brass} strokeDasharray="4 4" label={{ value: '2030 TAC (2.80M)', fill: palette.brass, fontSize: 10, position: 'insideTopRight' }} />
                        <ReferenceLine y={3.80} stroke={palette.ink} strokeDasharray="3 3" label={{ value: 'Peak Cap (3.80M)', fill: palette.ink, fontSize: 10, position: 'insideTopRight' }} />
                        <Bar dataKey="catchMt" radius={[6, 6, 0, 0]} barSize={56}>
                          {msyChartData.map((d) => (
                            <Cell key={d.name} fill={d.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </BlurFade>
              )}

              {chartTab === 'event' && (
                <BlurFade key="event" className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                </BlurFade>
              )}

              {chartTab === 'deflection' && (
                <BlurFade key="deflection" className="space-y-3">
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
