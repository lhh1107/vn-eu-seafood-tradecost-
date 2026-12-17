import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { EU27_COUNTRIES, SEAFOOD_CATALOG } from '../data/euCatalog';
import { type Lang } from '../lib/i18n';
import {
  calculateShipmentTradeCost,
  DEFAULT_SHIPMENT_INPUT,
  type IuuRegime,
  type RawMaterialTrack,
  type ShipmentInput,
} from '../lib/tradeCostEngine';
import { cn, formatPct, formatUSD } from '../lib/utils';
import { Badge, getChartPalette, SectionTitle, type ThemeMode } from './ui/Primitives';
import { MagicCard, NumberTicker } from './ui/MagicEffects';

export function CompareMode({
  lang,
  theme,
  baseInput,
}: {
  lang: Lang;
  theme: ThemeMode;
  baseInput: ShipmentInput;
}) {
  const palette = getChartPalette(theme);
  const [planA, setPlanA] = useState<ShipmentInput>(baseInput);
  const [planB, setPlanB] = useState<ShipmentInput>({
    ...baseInput,
    iuuRegime: 'GREEN_CARD',
    portHoldDays: 3,
    physicalBcpCheck: false,
  });

  const resA = useMemo(() => calculateShipmentTradeCost(planA), [planA]);
  const resB = useMemo(() => calculateShipmentTradeCost(planB), [planB]);

  const applyPreset = (id: 'yellow_vs_green' | 'trackA_vs_B' | 'wild_vs_farmed' | 'north_vs_landlocked') => {
    if (id === 'yellow_vs_green') {
      setPlanA({ ...DEFAULT_SHIPMENT_INPUT, hs6: '030487', iuuRegime: 'YELLOW_CARD', portHoldDays: 18, physicalBcpCheck: true });
      setPlanB({ ...DEFAULT_SHIPMENT_INPUT, hs6: '030487', iuuRegime: 'GREEN_CARD', portHoldDays: 3, physicalBcpCheck: false });
    } else if (id === 'trackA_vs_B') {
      setPlanA({ ...DEFAULT_SHIPMENT_INPUT, hs6: '160414', fobValueUsd: 114400, rawTrack: 'TRACK_A', trqInQuota: true, portHoldDays: 14 });
      setPlanB({ ...DEFAULT_SHIPMENT_INPUT, hs6: '160414', fobValueUsd: 114400, rawTrack: 'TRACK_B', trqInQuota: false, portHoldDays: 14 });
    } else if (id === 'wild_vs_farmed') {
      setPlanA({ ...DEFAULT_SHIPMENT_INPUT, hs6: '030487', fobValueUsd: 162800, portHoldDays: 18, physicalBcpCheck: true });
      setPlanB({ ...DEFAULT_SHIPMENT_INPUT, hs6: '030617', fobValueUsd: 206800, portHoldDays: 3, physicalBcpCheck: false });
    } else {
      setPlanA({ ...DEFAULT_SHIPMENT_INPUT, destIso3: 'NLD', incoterm: 'DAP', portHoldDays: 14 });
      setPlanB({ ...DEFAULT_SHIPMENT_INPUT, destIso3: 'AUT', incoterm: 'DAP', portHoldDays: 14 });
    }
  };

  const chartData = [
    {
      metric: lang === 'vi' ? 'Cước + ETS + BH' : 'Freight+ETS+Ins',
      PlanA: resA.oceanOrAirFreightUsd + resA.euEtsUsd + resA.marineInsuranceUsd,
      PlanB: resB.oceanOrAirFreightUsd + resB.euEtsUsd + resB.marineInsuranceUsd,
    },
    { metric: lang === 'vi' ? 'Thuế EU' : 'EU Duty', PlanA: resA.importDutyUsd, PlanB: resB.importDutyUsd },
    {
      metric: lang === 'vi' ? 'Lưu bãi & Kiểm IUU' : 'Hold & IUU BCP',
      PlanA: resA.demurrageUsd + resA.inlandPlugUsd + resA.extraPhysicalBcpUsd,
      PlanB: resB.demurrageUsd + resB.inlandPlugUsd + resB.extraPhysicalBcpUsd,
    },
    {
      metric: lang === 'vi' ? 'Cảng & Nội địa EU' : 'EU Port & Inland',
      PlanA: resA.euPortBaseUsd + resA.bcpVetFeeUsd + resA.euInlandTruckUsd,
      PlanB: resB.euPortBaseUsd + resB.bcpVetFeeUsd + resB.euInlandTruckUsd,
    },
  ];

  const deltaCash = resB.totalDirectTradeCostUsd - resA.totalDirectTradeCostUsd;
  const deltaPerKg = resB.landedCostPerKgUsd - resA.landedCostPerKgUsd;

  const renderPlanEditor = (label: string, plan: ShipmentInput, setPlan: (p: ShipmentInput) => void, tone: 'brass' | 'teal') => (
    <div className="editorial-subtle rounded-xl p-4 space-y-3">
      <Badge tone={tone}>{label}</Badge>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">HS6</label>
          <select
            value={plan.hs6}
            onChange={(e) => {
              const p = SEAFOOD_CATALOG.find((x) => x.hs6 === e.target.value);
              setPlan({
                ...plan,
                hs6: e.target.value,
                fobValueUsd: p ? Math.round(plan.netWeightTonnes * p.refFobUsdPerTon) : plan.fobValueUsd,
              });
            }}
            className="editorial-input cursor-pointer w-full rounded-lg px-2.5 py-2 text-xs"
          >
            {SEAFOOD_CATALOG.map((p) => (
              <option key={p.hs6} value={p.hs6}>
                {p.hs6} — {lang === 'vi' ? p.nameVi : p.nameEn}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">EU27</label>
          <select
            value={plan.destIso3}
            onChange={(e) => setPlan({ ...plan, destIso3: e.target.value })}
            className="editorial-input cursor-pointer w-full rounded-lg px-2.5 py-2 text-xs"
          >
            {EU27_COUNTRIES.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {lang === 'vi' ? c.nameVi : c.nameEn}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            {lang === 'vi' ? 'Nguồn nguyên liệu' : 'Raw Track'}
          </label>
          <select
            value={plan.rawTrack}
            onChange={(e) => setPlan({ ...plan, rawTrack: e.target.value as RawMaterialTrack })}
            className="editorial-input cursor-pointer w-full rounded-lg px-2.5 py-2 text-xs"
          >
            <option value="TRACK_A">Track A (Nội địa + EUR.1)</option>
            <option value="TRACK_B">Track B (Nhập khẩu — Mất EUR.1)</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            {lang === 'vi' ? 'IUU & Số ngày giữ' : 'IUU & Hold Days'}
          </label>
          <div className="flex gap-1.5">
            <select
              value={plan.iuuRegime}
              onChange={(e) => {
                const r = e.target.value as IuuRegime;
                setPlan({
                  ...plan,
                  iuuRegime: r,
                  portHoldDays: r === 'GREEN_CARD' ? 3 : 18,
                  physicalBcpCheck: r !== 'GREEN_CARD',
                });
              }}
              className="editorial-input cursor-pointer flex-1 rounded-lg px-2 py-2 text-xs"
            >
              <option value="YELLOW_CARD">Yellow Card</option>
              <option value="GREEN_CARD">Green Card</option>
              <option value="RED_CARD">Red Card</option>
            </select>
            <input
              type="number"
              min={1}
              max={30}
              value={plan.portHoldDays}
              onChange={(e) => setPlan({ ...plan, portHoldDays: Math.max(1, Number(e.target.value) || 1) })}
              className="editorial-input font-mono-num w-16 rounded-lg px-2 py-2 text-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <MagicCard className="p-5 sm:p-6">
        <div className="space-y-4">
          <SectionTitle
            eyebrow={lang === 'vi' ? 'Đối chiếu kịch bản' : 'Scenario Diff'}
            title={lang === 'vi' ? 'So sánh 2 phương án xuất khẩu' : 'Side-by-Side Export Comparison'}
            subtitle={lang === 'vi' ? 'Chọn nhanh kịch bản mẫu hoặc tự chỉnh độc lập Phương án A và B.' : 'Pick a preset or adjust Plan A and Plan B independently.'}
          />

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'yellow_vs_green' as const, vi: 'Thẻ Vàng (18d) vs. Thẻ Xanh (3d)', en: 'Yellow Card (18d) vs. Green Card (3d)' },
              { id: 'trackA_vs_B' as const, vi: 'Cá ngừ hộp: Track A (0% TRQ) vs. Track B (20.5%)', en: 'Canned Tuna: Track A vs. Track B' },
              { id: 'wild_vs_farmed' as const, vi: 'Cá ngừ khai thác vs. Tôm nuôi (Miễn IUU)', en: 'Wild Tuna vs. Farmed Shrimp' },
              { id: 'north_vs_landlocked' as const, vi: 'Hà Lan (Cảng biển) vs. Áo (Nội địa)', en: 'Netherlands vs. Austria (Landlocked)' },
            ].map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => applyPreset(pr.id)}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--brand-signal)]" />
                {lang === 'vi' ? pr.vi : pr.en}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {renderPlanEditor(lang === 'vi' ? 'Phương án A' : 'Plan A', planA, setPlanA, 'brass')}
            {renderPlanEditor(lang === 'vi' ? 'Phương án B' : 'Plan B', planB, setPlanB, 'teal')}
          </div>
        </div>
      </MagicCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MagicCard className="p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {lang === 'vi' ? 'Trade Cost Lớp 1 — A' : 'Layer 1 Trade Cost — A'}
          </div>
          <div className="text-2xl font-bold text-[var(--brand-brass)] mt-1">
            <NumberTicker value={resA.totalDirectTradeCostUsd} prefix="$" />
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
            {formatPct(resA.directTradeCostPctFob, 1)} FOB • {formatUSD(resA.landedCostPerKgUsd, 2)}/kg
          </div>
        </MagicCard>
        <MagicCard className="p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {lang === 'vi' ? 'Trade Cost Lớp 1 — B' : 'Layer 1 Trade Cost — B'}
          </div>
          <div className="text-2xl font-bold text-[var(--brand-teal)] mt-1">
            <NumberTicker value={resB.totalDirectTradeCostUsd} prefix="$" />
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
            {formatPct(resB.directTradeCostPctFob, 1)} FOB • {formatUSD(resB.landedCostPerKgUsd, 2)}/kg
          </div>
        </MagicCard>
        <MagicCard beam className="shadow-xs">
          <div className="p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {lang === 'vi' ? 'Chênh lệch (B − A)' : 'Net Delta (B − A)'}
            </div>
            <div className={cn('text-2xl font-bold mt-1', deltaCash <= 0 ? 'text-[var(--brand-teal)]' : 'text-[var(--brand-crimson)]')}>
              <NumberTicker value={deltaCash} prefix={deltaCash > 0 ? '+$' : '$'} />
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
              {deltaPerKg > 0 ? '+' : ''}{formatUSD(deltaPerKg, 2)}/kg • AVE: {resA.aveIuuPct}% → {resB.aveIuuPct}%
            </div>
          </div>
        </MagicCard>
      </div>

      <MagicCard className="p-5">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 20, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
              <XAxis dataKey="metric" stroke={palette.axis} fontSize={11} />
              <YAxis stroke={palette.axis} fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: palette.tooltipBg,
                  border: `1px solid ${palette.tooltipBorder}`,
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: palette.tooltipText,
                }}
                formatter={(v: number) => [formatUSD(v)]}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="PlanA" name={lang === 'vi' ? 'Phương án A' : 'Plan A'} fill={palette.brass} radius={[5, 5, 0, 0]} />
              <Bar dataKey="PlanB" name={lang === 'vi' ? 'Phương án B' : 'Plan B'} fill={palette.teal} radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </MagicCard>
    </div>
  );
}
