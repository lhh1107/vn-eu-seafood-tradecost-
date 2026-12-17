import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Ship,
  Plane,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Info,
  Search,
  SlidersHorizontal,
  Download,
  Printer,
  BookmarkCheck,
  Bookmark,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Receipt,
  Layers,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import { EU27_COUNTRIES, SEAFOOD_CATALOG, VN_AIRPORTS, VN_SEAPORTS } from '../data/euCatalog';
import { COPY, type Lang } from '../lib/i18n';
import {
  calculateShipmentTradeCost,
  DEFAULT_SHIPMENT_INPUT,
  runThreeQuickScenarios,
  type EquipmentType,
  type Incoterm,
  type IuuRegime,
  type MarketTier,
  type OriginPort,
  type ShipmentInput,
} from '../lib/tradeCostEngine';
import { cn, formatEUR, formatPct, formatUSD } from '../lib/utils';
import { Badge, getChartPalette, SectionTitle, type ThemeMode } from './ui/Primitives';
import { BlurFade, MagicCard, MaritimeCorridorDiagram, NumberTicker } from './ui/MagicEffects';
import { MaritimeRouteMap } from './MaritimeRouteMap';

interface BusinessCalculatorProps {
  lang: Lang;
  theme: ThemeMode;
  input: ShipmentInput;
  onChange: (next: ShipmentInput) => void;
  onSaveDraft: () => void;
  draftSaved: boolean;
}

const QUICK_PRODUCTS = [
  { hs6: '030487', vi: 'Cá ngừ phi-lê', en: 'Tuna Fillets' },
  { hs6: '160414', vi: 'Cá ngừ hộp (TRQ)', en: 'Canned Tuna' },
  { hs6: '030749', vi: 'Mực đông lạnh', en: 'Frozen Squid' },
  { hs6: '030614', vi: 'Cua biển', en: 'Marine Crabs' },
  { hs6: '030617', vi: 'Tôm nuôi', en: 'Farmed Shrimp' },
  { hs6: '030462', vi: 'Cá tra phi-lê', en: 'Pangasius' },
];

export function BusinessCalculator({
  lang,
  theme,
  input,
  onChange,
  onSaveDraft,
  draftSaved,
}: BusinessCalculatorProps) {
  const t = COPY[lang];
  const palette = getChartPalette(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [resultView, setResultView] = useState<'layer1' | 'layer2'>('layer1');

  const result = useMemo(() => calculateShipmentTradeCost(input), [input]);
  const quickScenarios = useMemo(() => runThreeQuickScenarios(input), [input]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SEAFOOD_CATALOG;
    return SEAFOOD_CATALOG.filter(
      (p) =>
        p.hs6.includes(q) ||
        p.nameVi.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.cohort.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const setField = <K extends keyof ShipmentInput>(key: K, val: ShipmentInput[K]) => {
    onChange({ ...input, [key]: val });
  };

  const handleSelectProduct = (hs6: string) => {
    const prod = SEAFOOD_CATALOG.find((p) => p.hs6 === hs6);
    if (!prod) return;
    const nextEquip: EquipmentType =
      prod.tempClass === 'chilled_fresh' ? 'AIR' : input.equipment === 'AIR' ? '40HRF' : input.equipment;
    const isNowAir = nextEquip === 'AIR';
    const nextWeight = isNowAir ? 1.5 : nextEquip === '20RF' ? 12 : 22;
    const nextHold = !prod.isWild ? 3 : input.iuuRegime === 'GREEN_CARD' ? 3 : isNowAir ? 3 : 18;
    const curCountry = EU27_COUNTRIES.find((c) => c.iso3 === input.destIso3) || EU27_COUNTRIES[0];
    const nextOrigin = isNowAir ? VN_AIRPORTS[0].code : VN_SEAPORTS[0].code;
    const nextDestPort = isNowAir ? curCountry.airports[0].code : curCountry.seaports[0].code;
    onChange({
      ...input,
      hs6,
      equipment: nextEquip,
      originPort: (isNowAir ? VN_AIRPORTS : VN_SEAPORTS).some((p) => p.code === input.originPort) ? input.originPort : nextOrigin,
      destPortCode: nextDestPort,
      netWeightTonnes: nextWeight,
      fobValueUsd: Math.round(nextWeight * prod.refFobUsdPerTon),
      portHoldDays: nextHold,
      physicalBcpCheck: prod.isWild && input.iuuRegime === 'YELLOW_CARD',
    });
    setSearchQuery('');
    setShowDropdown(false);
  };

  const handleRegimeChange = (regime: IuuRegime) => {
    const hold = !result.product.isWild ? 3 : regime === 'GREEN_CARD' ? 3 : regime === 'YELLOW_CARD' ? 18 : 21;
    onChange({
      ...input,
      iuuRegime: regime,
      portHoldDays: hold,
      physicalBcpCheck: result.product.isWild && regime !== 'GREEN_CARD',
    });
  };

  const handleExportCsv = () => {
    const headers = ['Category', 'Line_Item', 'Original_Currency', 'Original_Amount', 'Amount_USD', 'Payer'];
    const rows = [
      ['goods', `FOB Cargo Value (${result.product.hs6})`, 'USD', input.fobValueUsd, input.fobValueUsd, 'SELLER'],
      ...result.lineItems.map((it) => [
        it.category,
        lang === 'vi' ? it.labelVi : it.labelEn,
        it.originalCurrency,
        it.originalAmount,
        it.amountUsd,
        it.payer,
      ]),
      ['SUMMARY', 'Layer 1 Total Direct Trade Cost', 'USD', result.totalDirectTradeCostUsd, result.totalDirectTradeCostUsd, 'ALL'],
      ['SUMMARY', 'Layer 1 Total Landed Cost', 'USD', result.totalLandedCostUsd, result.totalLandedCostUsd, 'ALL'],
      ['LAYER2_IMPLICIT', `Ver4 IUU AVE Benchmark (${result.aveIuuPct}% of FOB — NOT added to Layer 1)`, 'USD', result.aveIuuEquivalentUsd, result.aveIuuEquivalentUsd, 'ECONOMIC'],
    ];
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VNM-EU-TradeCost-${result.product.hs6}-${result.country.iso3}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const segments = useMemo(() => {
    const tot = Math.max(1, result.totalDirectTradeCostUsd);
    const list = [
      { id: 'origin', label: lang === 'vi' ? 'Đầu VN' : 'VN Origin', usd: result.originComplianceUsd, color: '#6c7782' },
      {
        id: 'freight',
        label: lang === 'vi' ? 'Cước + ETS + BH' : 'Freight+ETS+Ins',
        usd: result.oceanOrAirFreightUsd + result.euEtsUsd + result.marineInsuranceUsd,
        color: palette.ink,
      },
      { id: 'tariff', label: lang === 'vi' ? 'Thuế EU' : 'EU Duty', usd: result.importDutyUsd, color: palette.signal },
      {
        id: 'eu_port',
        label: lang === 'vi' ? 'Cảng & Nội địa EU' : 'EU Port & Inland',
        usd: result.euPortBaseUsd + result.bcpVetFeeUsd + result.euInlandTruckUsd,
        color: palette.teal,
      },
      {
        id: 'hold',
        label: lang === 'vi' ? 'Lưu bãi & Kiểm IUU' : 'Hold & IUU BCP',
        usd: result.demurrageUsd + result.inlandPlugUsd + result.extraPhysicalBcpUsd,
        color: palette.brass,
      },
    ].filter((x) => x.usd > 0);
    return list.map((x) => ({ ...x, pct: (x.usd / tot) * 100 }));
  }, [result, lang, palette]);

  const scenarioCompareChart = useMemo(
    () => [
      { name: t.scBest, tradeCost: quickScenarios.best.totalDirectTradeCostUsd, color: palette.teal },
      { name: t.scBase, tradeCost: quickScenarios.yellow.totalDirectTradeCostUsd, color: palette.brass },
      { name: t.scStress, tradeCost: quickScenarios.stress.totalDirectTradeCostUsd, color: palette.crimson },
    ],
    [quickScenarios, t, palette]
  );

  const aveCoveragePct =
    result.aveIuuEquivalentUsd > 0
      ? Math.min(100, (result.directIuuHoldCashUsd / result.aveIuuEquivalentUsd) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT DECK: CLEAN EDITORIAL PARAMETER PANEL (5 cols) */}
      <div className="lg:col-span-5 space-y-5 no-print">
        {/* STEP 1: PRODUCT & CORRIDOR */}
        <MagicCard className="p-5 sm:p-6">
          <div className="space-y-5">
            <SectionTitle
              eyebrow={lang === 'vi' ? 'Bước 01' : 'Step 01'}
              title={lang === 'vi' ? 'Mặt hàng & Hải trình' : 'Commodity & Corridor'}
              right={
                <button
                  type="button"
                  onClick={() => onChange(DEFAULT_SHIPMENT_INPUT)}
                  className="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--brand-signal)] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              }
            />

            {/* Quick-pick species chips */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRODUCTS.map((qp) => {
                  const active = input.hs6 === qp.hs6;
                  return (
                    <button
                      key={qp.hs6}
                      type="button"
                      onClick={() => handleSelectProduct(qp.hs6)}
                      className={cn(
                        'cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-all',
                        active
                          ? 'bg-[var(--brand-ink)] text-[var(--bg-card)] border-[var(--brand-ink)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)] hover:border-[var(--brand-signal)]'
                      )}
                    >
                      {lang === 'vi' ? qp.vi : qp.en}
                    </button>
                  );
                })}
              </div>

              {/* Searchable HS6 selector */}
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={
                    showDropdown
                      ? searchQuery
                      : `${result.product.hs6} — ${lang === 'vi' ? result.product.nameVi : result.product.nameEn}`
                  }
                  onFocus={() => {
                    setShowDropdown(true);
                    setSearchQuery('');
                  }}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchProduct}
                  className="editorial-input w-full rounded-xl pl-9 pr-3 py-2.5 text-sm"
                />
                {showDropdown && (
                  <div className="absolute z-40 mt-1.5 w-full max-h-72 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl divide-y divide-[var(--border-soft)]">
                    {filteredProducts.map((p) => (
                      <button
                        key={p.hs6}
                        type="button"
                        onClick={() => handleSelectProduct(p.hs6)}
                        className={cn(
                          'cursor-pointer w-full text-left px-3.5 py-2.5 hover:bg-[var(--bg-subtle)] transition-colors flex items-start justify-between gap-2',
                          p.hs6 === input.hs6 && 'bg-[var(--bg-subtle)]'
                        )}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-xs font-bold text-[var(--brand-signal)]">{p.hs6}</span>
                            <span className="text-xs font-medium text-[var(--text-main)]">
                              {lang === 'vi' ? p.nameVi : p.nameEn}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            MFN {p.mfnTariffPct}% → EVFTA {p.hasTrq ? '0% TRQ' : `${p.evfta2026Pct}%`} •{' '}
                            {p.isWild ? `AVE +${p.aveIuuPct}%` : lang === 'vi' ? 'Miễn C/C IUU' : 'IUU Exempt'}
                          </div>
                        </div>
                        <Badge tone={p.sourceTag === 'verified_ver4' ? 'ink' : 'stone'} className="text-[10px]">
                          {p.sourceTag === 'verified_ver4' ? 'Ver4' : 'Ch.03/16'}
                        </Badge>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowDropdown(false)}
                      className="cursor-pointer w-full py-2 text-center text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] bg-[var(--bg-subtle)]"
                    >
                      {lang === 'vi' ? 'Đóng danh sách' : 'Close'}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={result.product.isWild ? 'brass' : 'teal'}>
                  {result.product.isWild
                    ? lang === 'vi'
                      ? 'Khai thác biển (Cần C/C IUU)'
                      : 'Wild Capture (IUU C/C)'
                    : lang === 'vi'
                      ? 'Nuôi trồng (Miễn IUU)'
                      : 'Aquaculture (Exempt)'}
                </Badge>
                <Badge tone={result.product.sourceTag === 'verified_ver4' ? 'ink' : 'stone'}>
                  {result.product.sourceTag === 'verified_ver4'
                    ? `Ver4 AVE +${result.product.aveIuuPct}%`
                    : lang === 'vi'
                      ? 'Mã mở rộng Ch.03/16'
                      : 'Extended Ch.03/16'}
                </Badge>
              </div>
            </div>

            {/* Equipment Mode (placed before ports so Sea/Air port lists switch automatically) */}
            <div className="grid grid-cols-3 gap-2">
              {(['20RF', '40HRF', 'AIR'] as EquipmentType[]).map((eq) => {
                const active = input.equipment === eq;
                return (
                  <button
                    key={eq}
                    type="button"
                    onClick={() => {
                      const isNowAir = eq === 'AIR';
                      const w = isNowAir ? 1.5 : eq === '20RF' ? 12 : 22;
                      const nextOriginList = isNowAir ? VN_AIRPORTS : VN_SEAPORTS;
                      const nextDestList = isNowAir ? result.country.airports : result.country.seaports;
                      onChange({
                        ...input,
                        equipment: eq,
                        originPort: nextOriginList.some((p) => p.code === input.originPort)
                          ? input.originPort
                          : nextOriginList[0].code,
                        destPortCode: nextDestList[0].code,
                        netWeightTonnes: w,
                        fobValueUsd: Math.round(w * result.product.refFobUsdPerTon),
                        portHoldDays: isNowAir ? Math.min(input.portHoldDays, 4) : input.portHoldDays,
                      });
                    }}
                    className={cn(
                      'cursor-pointer rounded-xl border py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all',
                      active
                        ? 'bg-[var(--brand-ink)] text-[var(--bg-card)] border-[var(--brand-ink)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    {eq === 'AIR' ? <Plane className="w-3.5 h-3.5" /> : <Ship className="w-3.5 h-3.5" />}
                    {eq === 'AIR' ? 'AIR (Perishable)' : eq}
                  </button>
                );
              })}
            </div>

            {/* Origin Port/Airport -> EU Country + Specific EU Seaport/Airport */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  {input.equipment === 'AIR'
                    ? lang === 'vi'
                      ? 'Sân bay xuất khẩu (Việt Nam)'
                      : 'Origin Airport (Vietnam)'
                    : t.originPort}
                </label>
                <select
                  value={result.originHub.code}
                  onChange={(e) => setField('originPort', e.target.value as OriginPort)}
                  className="editorial-input cursor-pointer w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {(input.equipment === 'AIR' ? VN_AIRPORTS : VN_SEAPORTS).map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    {t.destCountry}
                  </label>
                  <select
                    value={input.destIso3}
                    onChange={(e) => {
                      const nextC = EU27_COUNTRIES.find((c) => c.iso3 === e.target.value) || EU27_COUNTRIES[0];
                      const nextHub = input.equipment === 'AIR' ? nextC.airports[0] : nextC.seaports[0];
                      onChange({ ...input, destIso3: nextC.iso3, destPortCode: nextHub.code });
                    }}
                    className="editorial-input cursor-pointer w-full rounded-xl px-3 py-2.5 text-sm"
                  >
                    {EU27_COUNTRIES.map((c) => (
                      <option key={c.iso3} value={c.iso3}>
                        {lang === 'vi' ? c.nameVi : c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    {input.equipment === 'AIR'
                      ? lang === 'vi'
                        ? 'Sân bay nhập khẩu (EU BCP)'
                        : 'EU Destination Airport (BCP)'
                      : lang === 'vi'
                        ? 'Cảng biển cửa ngõ (EU BCP)'
                        : 'EU Gateway Seaport (BCP)'}
                  </label>
                  <select
                    value={result.destHub.code}
                    onChange={(e) => setField('destPortCode', e.target.value)}
                    className="editorial-input cursor-pointer w-full rounded-xl px-3 py-2.5 text-sm"
                  >
                    {(input.equipment === 'AIR' ? result.country.airports : result.country.seaports).map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Weight & FOB */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  {t.netWeight}
                </label>
                <input
                  type="number"
                  min={0.2}
                  max={28}
                  step={0.5}
                  value={input.netWeightTonnes}
                  onChange={(e) => {
                    const w = Math.max(0.1, Number(e.target.value) || 0);
                    onChange({
                      ...input,
                      netWeightTonnes: w,
                      fobValueUsd: Math.round(w * result.product.refFobUsdPerTon),
                    });
                  }}
                  className="editorial-input font-mono-num w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t.fobValue}
                  </label>
                  <button
                    type="button"
                    onClick={() => setField('fobValueUsd', Math.round(input.netWeightTonnes * result.product.refFobUsdPerTon))}
                    className="cursor-pointer text-[11px] font-semibold text-[var(--brand-signal)] hover:underline"
                  >
                    Auto
                  </button>
                </div>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={input.fobValueUsd}
                  onChange={(e) => setField('fobValueUsd', Math.max(0, Number(e.target.value) || 0))}
                  className="editorial-input font-mono-num w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </MagicCard>

        {/* STEP 2: IUU CLEARANCE & ORIGIN */}
        <MagicCard className="p-5 sm:p-6">
          <div className="space-y-4">
            <SectionTitle
              eyebrow={lang === 'vi' ? 'Bước 02' : 'Step 02'}
              title={lang === 'vi' ? 'Kịch bản Biên giới IUU & EVFTA' : 'Border Clearance & Origin Rules'}
            />

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'GREEN_CARD' as IuuRegime, vi: 'Thẻ Xanh (3d)', en: 'Green (3d)', activeCls: 'bg-[var(--brand-teal)] text-white border-transparent' },
                  { id: 'YELLOW_CARD' as IuuRegime, vi: 'Thẻ Vàng (18d)', en: 'Yellow (18d)', activeCls: 'bg-[var(--brand-brass)] text-white border-transparent' },
                  { id: 'RED_CARD' as IuuRegime, vi: 'Thẻ Đỏ (Cấm)', en: 'Red (Ban)', activeCls: 'bg-[var(--brand-crimson)] text-white border-transparent' },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleRegimeChange(sc.id)}
                  className={cn(
                    'cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-semibold text-center transition-all',
                    input.iuuRegime === sc.id
                      ? sc.activeCls
                      : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {lang === 'vi' ? sc.vi : sc.en}
                </button>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-[var(--text-sub)]">{t.portHoldDays}</span>
                <span className="font-mono-num font-bold text-[var(--brand-signal)]">
                  {input.portHoldDays} {lang === 'vi' ? 'ngày' : 'days'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={input.portHoldDays}
                onChange={(e) => setField('portHoldDays', Number(e.target.value))}
                className="maritime-slider w-full"
              />
            </div>

            {result.product.isWild && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {(['TRACK_A', 'TRACK_B'] as const).map((tr) => {
                    const active = input.rawTrack === tr;
                    return (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => setField('rawTrack', tr)}
                        className={cn(
                          'cursor-pointer rounded-xl border px-3 py-2 text-xs text-left transition-all',
                          active
                            ? 'bg-[var(--bg-subtle)] border-[var(--brand-signal)] text-[var(--text-main)]'
                            : 'bg-transparent border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                        )}
                      >
                        <div className="font-semibold">{tr === 'TRACK_A' ? 'Track A (Nội địa)' : 'Track B (Nhập khẩu)'}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {tr === 'TRACK_A'
                            ? lang === 'vi'
                              ? 'Đủ điều kiện EUR.1'
                              : 'EUR.1 eligible'
                            : lang === 'vi'
                              ? 'Mất ưu đãi EVFTA'
                              : 'Forfeits EVFTA'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {result.product.hasTrq && input.rawTrack === 'TRACK_A' && (
                  <label className="cursor-pointer flex items-center gap-2 rounded-xl border border-[var(--brand-teal)]/30 bg-[var(--brand-teal)]/8 px-3 py-2 text-xs text-[var(--text-main)]">
                    <input
                      type="checkbox"
                      checked={input.trqInQuota}
                      onChange={(e) => setField('trqInQuota', e.target.checked)}
                      className="rounded accent-[#0d6e5b]"
                    />
                    <span>{input.trqInQuota ? t.trqInQuota : t.trqOutQuota}</span>
                  </label>
                )}

                {result.product.aseanCumulation && input.rawTrack === 'TRACK_B' && (
                  <label className="cursor-pointer flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]">
                    <input
                      type="checkbox"
                      checked={input.useAseanCumulation}
                      onChange={(e) => setField('useAseanCumulation', e.target.checked)}
                      className="rounded accent-[#c84b31]"
                    />
                    <span>{t.aseanCumulation}</span>
                  </label>
                )}
              </div>
            )}
          </div>
        </MagicCard>

        {/* STEP 3: COLLAPSIBLE ADVANCED & FORWARDER OVERRIDE */}
        <div className="editorial-card rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="cursor-pointer w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)]/60 transition-colors"
          >
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="w-4 h-4 text-[var(--brand-signal)]" />
              <div>
                <div className="text-sm font-semibold text-[var(--text-main)]">
                  {lang === 'vi' ? 'Nhập báo giá Forwarder & Tùy chỉnh nâng cao' : 'Forwarder Quote Override & Advanced'}
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  {result.usingOverrideQuote
                    ? lang === 'vi'
                      ? `Đang dùng báo giá thực tế (${formatUSD(input.overrideOceanUsd!)})`
                      : `Live quote active (${formatUSD(input.overrideOceanUsd!)})`
                    : `${input.incoterm} • Free time ${input.freeTimeDays}d • Benchmark ${input.marketTier}`}
                </div>
              </div>
            </div>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            )}
          </button>

          <AnimatePresence initial={false}>
            {showAdvanced && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden border-t border-[var(--border-soft)]"
              >
                <div className="px-5 sm:px-6 pb-6 pt-4 space-y-4">
                  {/* Incoterms */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                      {t.incoterms}
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['FOB', 'CIF', 'DAP', 'DDP'] as Incoterm[]).map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          onClick={() => setField('incoterm', inc)}
                          className={cn(
                            'cursor-pointer rounded-lg border py-1.5 text-xs font-semibold transition-all',
                            input.incoterm === inc
                              ? 'bg-[var(--brand-ink)] text-[var(--bg-card)] border-[var(--brand-ink)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)]'
                          )}
                        >
                          {inc}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Freight Override */}
                  <div className="space-y-2.5 pt-3 border-t border-[var(--border-soft)]">
                    <div className="text-xs font-semibold text-[var(--text-main)]">{t.freightOverrideTitle}</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['min', 'median', 'max'] as MarketTier[]).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => onChange({ ...input, marketTier: tier, overrideOceanUsd: null })}
                          className={cn(
                            'cursor-pointer rounded-lg border py-1.5 text-xs font-medium',
                            !result.usingOverrideQuote && input.marketTier === tier
                              ? 'bg-[var(--brand-signal)] text-white border-transparent'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)]'
                          )}
                        >
                          {tier === 'min' ? (lang === 'vi' ? 'Thấp' : 'Low') : tier === 'median' ? (lang === 'vi' ? 'Trung vị' : 'Median') : lang === 'vi' ? 'Cao điểm' : 'Peak'}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                          {lang === 'vi' ? 'Giá cước thực tế (USD)' : 'Live Quote (USD)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder={String(result.oceanOrAirFreightUsd)}
                          value={input.overrideOceanUsd ?? ''}
                          onChange={(e) => {
                            const v = e.target.value.trim();
                            setField('overrideOceanUsd', v === '' ? null : Number(v));
                          }}
                          className="editorial-input font-mono-num w-full rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[var(--text-muted)] mb-1">EUR/USD (ECB)</label>
                        <input
                          type="number"
                          step={0.005}
                          placeholder={String(result.fxEurUsd)}
                          value={input.overrideFxEurUsd ?? ''}
                          onChange={(e) => {
                            const v = e.target.value.trim();
                            setField('overrideFxEurUsd', v === '' ? null : Number(v));
                          }}
                          className="editorial-input font-mono-num w-full rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {result.usingOverrideQuote && (
                      <label className="cursor-pointer flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--text-main)]">
                        <input
                          type="checkbox"
                          checked={input.overrideIsAllIn}
                          onChange={(e) => setField('overrideIsAllIn', e.target.checked)}
                          className="rounded accent-[#c84b31]"
                        />
                        <span>{t.allInToggle}</span>
                      </label>
                    )}
                  </div>

                  {/* Free time & Toggles */}
                  <div className="space-y-2.5 pt-3 border-t border-[var(--border-soft)] text-xs text-[var(--text-sub)]">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>{t.freeTimeDays}</span>
                        <span className="font-mono-num font-semibold text-[var(--text-main)]">{input.freeTimeDays}d</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={7}
                        value={input.freeTimeDays}
                        onChange={(e) => setField('freeTimeDays', Number(e.target.value))}
                        className="maritime-slider w-full"
                      />
                    </div>
                    <label className="cursor-pointer flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={input.physicalBcpCheck}
                        onChange={(e) => setField('physicalBcpCheck', e.target.checked)}
                        className="rounded accent-[#b5670e]"
                      />
                      <span>{t.physicalCheck}</span>
                    </label>
                    <label className="cursor-pointer flex items-center gap-2 text-[var(--brand-crimson)]">
                      <input
                        type="checkbox"
                        checked={input.eur1Rejected}
                        onChange={(e) => setField('eur1Rejected', e.target.checked)}
                        className="rounded accent-[#b42318]"
                      />
                      <span>{t.eur1Rejected}</span>
                    </label>
                    <label className="cursor-pointer flex items-center gap-2 text-[var(--text-muted)]">
                      <input
                        type="checkbox"
                        checked={input.inlandPlugSeparate}
                        onChange={(e) => setField('inlandPlugSeparate', e.target.checked)}
                        className="rounded accent-[#102a43]"
                      />
                      <span>{t.inlandPlugSeparate}</span>
                    </label>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* RIGHT DECK: EXECUTIVE LANDED COST TERMINAL (7 cols) */}
      <div className="lg:col-span-7 space-y-5">
        {/* HERO READOUT WITH MAGIC UI BORDER BEAM & NUMBER TICKERS */}
        <MagicCard beam className="shadow-sm">
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-[var(--border-soft)]">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={result.usingOverrideQuote ? 'teal' : 'brass'}>
                  {result.usingOverrideQuote ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Info className="w-3.5 h-3.5" />}
                  {result.usingOverrideQuote ? t.accuracyHigh : t.accuracyMed}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 no-print">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors"
                >
                  {draftSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-[var(--brand-teal)]" /> : <Bookmark className="w-3.5 h-3.5" />}
                  {draftSaved ? (lang === 'vi' ? 'Đã lưu' : 'Saved') : lang === 'vi' ? 'Lưu' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-signal)] hover:opacity-90 text-white px-3 py-1.5 text-xs font-semibold transition-opacity"
                >
                  <Printer className="w-3.5 h-3.5" />
                  PDF
                </button>
              </div>
            </div>

            {/* Primary Live Spring-Animated KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-5">
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--brand-signal)]">
                  {t.totalLanded}
                </div>
                <div className="text-3xl sm:text-4xl font-bold text-[var(--text-main)] mt-1 tracking-tight">
                  <NumberTicker value={result.totalLandedCostUsd} prefix="$" decimals={0} />
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1.5 flex items-center gap-2">
                  <span className="font-mono-num font-semibold text-[var(--text-main)]">
                    <NumberTicker value={result.landedCostPerKgUsd} prefix="$" suffix="/kg" decimals={2} />
                  </span>
                  <span>•</span>
                  <span>FOB {formatUSD(input.fobValueUsd)}</span>
                </div>
              </div>

              <div className="sm:col-span-3 editorial-subtle rounded-xl p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.directTradeCost}
                </div>
                <div className="text-xl font-bold text-[var(--brand-ink)] mt-1">
                  <NumberTicker value={result.totalDirectTradeCostUsd} prefix="$" decimals={0} />
                </div>
                <div className="text-xs text-[var(--text-sub)] mt-0.5 font-mono-num">
                  {formatPct(result.directTradeCostPctFob, 1)} FOB • {result.appliedTariffPct}% duty
                </div>
              </div>

              <div className="sm:col-span-4 editorial-subtle rounded-xl p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  {input.incoterm} — {lang === 'vi' ? 'Phân bổ chi trả' : 'Cash Allocation'}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">{t.sellerShare}</span>
                    <span className="font-mono-num font-semibold text-[var(--text-main)]">{formatUSD(result.sellerPaysUsd)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">{t.buyerShare}</span>
                    <span className="font-mono-num font-semibold text-[var(--text-main)]">{formatUSD(result.buyerPaysUsd)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bespoke Animated Maritime Corridor Diagram */}
            <MaritimeCorridorDiagram
              originCode={result.originHub.code}
              gatewayPort={result.destHub.name}
              destName={lang === 'vi' ? result.country.nameVi : result.country.nameEn}
              transitRange={result.transitDaysRange}
              holdDays={input.portHoldDays}
              isLandlocked={result.country.landlocked && input.equipment !== 'AIR'}
              inlandKm={result.destHub.inlandKm ?? result.country.inlandKm}
              iuuRegime={input.iuuRegime}
              isAir={input.equipment === 'AIR'}
              lang={lang}
            />

            {/* Accurate Interactive Vietnam -> EU Nautical Route Map */}
            <MaritimeRouteMap
              originHub={result.originHub}
              destHub={result.destHub}
              country={result.country}
              isAir={input.equipment === 'AIR'}
              iuuRegime={input.iuuRegime}
              holdDays={input.portHoldDays}
              lang={lang}
              theme={theme}
            />

            {/* Segmented Cost Bar */}
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--bg-muted)]">
                {segments.map((seg) => (
                  <div
                    key={seg.id}
                    style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                    title={`${seg.label}: ${formatUSD(seg.usd)} (${seg.pct.toFixed(1)}%)`}
                    className="h-full transition-all duration-500"
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {segments.map((seg) => (
                  <div key={seg.id} className="inline-flex items-center gap-1.5 text-[var(--text-sub)]">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
                    <span>{seg.label}:</span>
                    <strong className="font-mono-num text-[var(--text-main)]">{formatUSD(seg.usd)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </MagicCard>

        {/* PHYSICAL / RASFF ALERTS */}
        {result.alerts.filter((a) => a.severity !== 'info').length > 0 && (
          <div className="space-y-2">
            {result.alerts
              .filter((a) => a.severity !== 'info')
              .map((al) => (
                <div
                  key={al.code}
                  className={cn(
                    'rounded-xl border px-4 py-3 flex items-start gap-3 text-xs leading-relaxed',
                    al.severity === 'critical'
                      ? 'bg-[#B42318]/8 border-[#B42318]/30 text-[var(--text-main)]'
                      : 'bg-[#B5670E]/10 border-[#B5670E]/30 text-[var(--text-main)]'
                  )}
                >
                  {al.severity === 'critical' ? (
                    <ShieldAlert className="w-4 h-4 text-[var(--brand-crimson)] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[var(--brand-brass)] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold">{lang === 'vi' ? al.titleVi : al.titleEn}</div>
                    <p className="text-[var(--text-sub)] mt-0.5">{lang === 'vi' ? al.detailVi : al.detailEn}</p>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* DUAL-LAYER DETAIL LEDGER WITH ANIMATED TAB PILL */}
        <MagicCard className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-4 mb-5 no-print">
            <div className="relative inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-soft)]">
              {(
                [
                  { id: 'layer1' as const, vi: 'Lớp 1: Hóa đơn tiền mặt', en: 'Layer 1: Cash Ledger', icon: <Receipt className="w-3.5 h-3.5" /> },
                  { id: 'layer2' as const, vi: 'Lớp 2: Chi phí ẩn AVE & 3 Kịch bản', en: 'Layer 2: Implicit AVE & 3 Scenarios', icon: <Layers className="w-3.5 h-3.5" /> },
                ] as const
              ).map((tb) => {
                const active = resultView === tb.id;
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setResultView(tb.id)}
                    className={cn(
                      'cursor-pointer relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                      active ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="ledgerSubTab"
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
            <span className="text-[11px] text-[var(--text-muted)]">
              {resultView === 'layer1'
                ? lang === 'vi'
                  ? 'Chỉ tính dòng tiền hữu hình phải trả'
                  : 'Out-of-pocket payments only'
                : lang === 'vi'
                  ? 'Tách biệt hoàn toàn — không cộng vào Lớp 1'
                  : 'Strictly separate from Layer 1'}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {resultView === 'layer1' ? (
              <BlurFade key="layer1" className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] uppercase tracking-widest text-[var(--text-muted)] border-b border-[var(--border-strong)]">
                      <tr>
                        <th className="py-2.5 pr-3">{lang === 'vi' ? 'Khoản mục' : 'Line Item'}</th>
                        <th className="py-2.5 px-2 text-right">{lang === 'vi' ? 'Nguyên tệ' : 'Orig.'}</th>
                        <th className="py-2.5 px-2 text-right">USD</th>
                        <th className="py-2.5 pl-2 text-right">{lang === 'vi' ? 'Bên trả' : 'Payer'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)]">
                      {result.lineItems.map((it) => (
                        <tr key={it.id} className="hover:bg-[var(--bg-subtle)]/55 transition-colors">
                          <td className="py-3 pr-3">
                            <div className="font-medium text-[var(--text-main)]">
                              {lang === 'vi' ? it.labelVi : it.labelEn}
                            </div>
                            {(it.noteVi || it.noteEn) && (
                              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                                {lang === 'vi' ? it.noteVi : it.noteEn}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right font-mono-num text-[var(--text-muted)] whitespace-nowrap">
                            {it.originalCurrency === 'EUR' ? formatEUR(it.originalAmount) : formatUSD(it.originalAmount)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono-num font-semibold text-[var(--text-main)] whitespace-nowrap">
                            {formatUSD(it.amountUsd)}
                          </td>
                          <td className="py-3 pl-2 text-right whitespace-nowrap">
                            <Badge tone={it.payer === 'SELLER' ? 'ink' : 'stone'} className="text-[10px]">
                              {it.payer === 'SELLER' ? (lang === 'vi' ? 'Bán (VN)' : 'Seller') : lang === 'vi' ? 'Mua (EU)' : 'Buyer'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {input.incoterm !== 'DDP' && result.product.isWild && result.directIuuHoldCashUsd > 0 && (
                  <div className="editorial-subtle rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-sub)] leading-relaxed">
                    {t.claimWarning}
                  </div>
                )}

                {input.incoterm === 'DDP' && result.ddpImportVatCashflowUsd > 0 && (
                  <div className="rounded-xl border border-[var(--brand-teal)]/30 bg-[var(--brand-teal)]/8 px-3.5 py-2.5 text-xs text-[var(--text-main)]">
                    {lang === 'vi'
                      ? `VAT nhập khẩu tạm ứng DDP (${result.country.nameVi}: ${result.country.foodVatPct}%): ${formatUSD(result.ddpImportVatCashflowUsd)} — được khấu trừ nên không cộng vào Landed Cost.`
                      : `Recoverable DDP Import VAT (${result.country.nameEn}: ${result.country.foodVatPct}%): ${formatUSD(result.ddpImportVatCashflowUsd)} — excluded from Landed Cost.`}
                  </div>
                )}
              </BlurFade>
            ) : (
              <BlurFade key="layer2" className="space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-editorial text-base font-semibold text-[var(--text-main)]">{t.layer2Title}</h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.layer2Note}</p>
                    </div>
                    <Badge tone={result.aveIuuPct > 0 ? 'brass' : 'teal'}>
                      AVE {formatPct(result.aveIuuPct, 2, true)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="editorial-subtle rounded-xl p-3.5">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        {lang === 'vi' ? 'Tổng rào cản AVE (Ver4)' : 'Total Ver4 AVE'}
                      </div>
                      <div className="text-lg font-bold text-[var(--brand-brass)] mt-1">
                        <NumberTicker value={result.aveIuuEquivalentUsd} prefix="$" />
                      </div>
                    </div>
                    <div className="editorial-subtle rounded-xl p-3.5">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        {lang === 'vi' ? 'Tiền mặt IUU đã có ở Lớp 1' : 'Cash IUU Inside Layer 1'}
                      </div>
                      <div className="text-lg font-bold text-[var(--brand-ink)] mt-1">
                        <NumberTicker value={result.directIuuHoldCashUsd} prefix="$" />
                      </div>
                    </div>
                    <div className="editorial-subtle rounded-xl p-3.5">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        {lang === 'vi' ? 'Chi phí ẩn ròng + Đọng vốn' : 'Implicit Residual'}
                      </div>
                      <div className="text-lg font-bold text-[var(--brand-signal)] mt-1">
                        <NumberTicker value={result.implicitResidualUsd} prefix="$" />
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {lang === 'vi' ? 'Đọng vốn:' : 'Working cap:'} {formatUSD(result.workingCapitalCostUsd)}
                      </div>
                    </div>
                  </div>

                  {result.aveIuuEquivalentUsd > 0 && (
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full rounded-full bg-[var(--brand-brass)]/25 overflow-hidden flex">
                        <div className="bg-[var(--brand-ink)] h-full transition-all duration-500" style={{ width: `${aveCoveragePct}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{lang === 'vi' ? `Đậm (${aveCoveragePct.toFixed(0)}%): Tiền mặt cảng/thuế Lớp 1` : `Ink (${aveCoveragePct.toFixed(0)}%): Layer 1 Cash`}</span>
                        <span>{lang === 'vi' ? 'Vàng đồng: Hao hụt chất lượng, chiết khấu, rủi ro đơn hàng' : 'Brass: Shelf-life decay, discounts, order risk'}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3-Scenario Comparison */}
                <div className="space-y-3 pt-4 border-t border-[var(--border-soft)]">
                  <h3 className="font-editorial text-base font-semibold text-[var(--text-main)]">{t.threeScenarios}</h3>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={scenarioCompareChart} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                        <XAxis dataKey="name" stroke={palette.axis} fontSize={11} />
                        <YAxis stroke={palette.axis} fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                        <Tooltip
                          cursor={{ fill: theme === 'dark' ? 'rgba(244,240,230,0.06)' : 'rgba(16,42,67,0.04)' }}
                          contentStyle={{
                            backgroundColor: palette.tooltipBg,
                            border: `1px solid ${palette.tooltipBorder}`,
                            borderRadius: '10px',
                            fontSize: '12px',
                            color: palette.tooltipText,
                          }}
                          formatter={(v: number) => [formatUSD(v), lang === 'vi' ? 'Trade Cost Lớp 1' : 'Layer 1 Trade Cost']}
                        />
                        <Bar dataKey="tradeCost" radius={[6, 6, 0, 0]} barSize={48}>
                          {scenarioCompareChart.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Article 18 Stress Test */}
                <div className="rounded-xl border border-[var(--brand-crimson)]/30 bg-[var(--brand-crimson)]/6 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-[var(--brand-crimson)]">
                      {lang === 'vi' ? 'Stress-test Điều 18: Buộc tiêu hủy tại EU' : 'Article 18: Mandatory EU Destruction'}
                    </div>
                    <div className="font-mono-num text-lg font-bold text-[var(--brand-crimson)] mt-1">
                      {formatUSD(result.article18DestructionLossUsd)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {lang === 'vi' ? 'Mất 100% hàng + cước + phí tiêu hủy (~€4.200)' : '100% cargo loss + freight + disposal (~€4,200)'}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-[var(--brand-brass)]">
                      {lang === 'vi' ? 'Stress-test Điều 18: Tái xuất / chuyển hướng' : 'Article 18: Re-export / Diversion'}
                    </div>
                    <div className="font-mono-num text-lg font-bold text-[var(--brand-brass)] mt-1">
                      {formatUSD(result.article18ReexportCostUsd)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {lang === 'vi' ? 'Cước quay đầu + lưu bãi + chiết khấu (~25%)' : 'Return freight + demurrage + discount (~25%)'}
                    </div>
                  </div>
                </div>
              </BlurFade>
            )}
          </AnimatePresence>
        </MagicCard>
      </div>
    </div>
  );
}
