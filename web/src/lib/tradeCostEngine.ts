import {
  EU27_COUNTRIES,
  SEAFOOD_CATALOG,
  VN_AIRPORTS,
  VN_SEAPORTS,
  type DestCluster,
  type EuMemberCountry,
  type PortHub,
  type SeafoodProduct,
} from '../data/euCatalog';
import freightSnapshot from '../data/freight_snapshot_latest.json';

export type OriginPort = string;
export type EquipmentType = '20RF' | '40HRF' | 'AIR';
export type Incoterm = 'FOB' | 'CIF' | 'DAP' | 'DDP';
export type RawMaterialTrack = 'TRACK_A' | 'TRACK_B';
export type IuuRegime = 'YELLOW_CARD' | 'GREEN_CARD' | 'RED_CARD';
export type MarketTier = 'min' | 'median' | 'max';

export interface ShipmentInput {
  hs6: string;
  originPort: OriginPort;
  destIso3: string;
  destPortCode?: string; // Specific EU seaport or airport code (e.g. NLRTM, AMS, DEBRV, FRA, ESVGO)
  incoterm: Incoterm;
  equipment: EquipmentType;
  netWeightTonnes: number;
  fobValueUsd: number;
  rawTrack: RawMaterialTrack;
  trqInQuota: boolean;
  useAseanCumulation: boolean;
  iuuRegime: IuuRegime;
  eur1Rejected: boolean;
  portHoldDays: number;
  freeTimeDays: number;
  physicalBcpCheck: boolean;
  inlandPlugSeparate: boolean;
  includeVnInlandTruck: boolean;
  marketTier: MarketTier;
  overrideOceanUsd: number | null;
  overrideIsAllIn: boolean;
  overrideFxEurUsd: number | null;
}

export interface CostLineItem {
  id: string;
  labelVi: string;
  labelEn: string;
  amountUsd: number;
  originalCurrency: 'USD' | 'EUR';
  originalAmount: number;
  payer: 'SELLER' | 'BUYER';
  category: 'goods' | 'origin' | 'freight' | 'tariff' | 'eu_port' | 'iuu_hold';
  noteVi?: string;
  noteEn?: string;
}

export interface PhysicalRiskAlert {
  severity: 'critical' | 'warning' | 'info';
  code: string;
  titleVi: string;
  titleEn: string;
  detailVi: string;
  detailEn: string;
}

export interface ShipmentResult {
  product: SeafoodProduct;
  country: EuMemberCountry;
  originHub: PortHub;
  destHub: PortHub;
  fxEurUsd: number;
  usingOverrideQuote: boolean;
  accuracyBandPct: [number, number];
  transitDaysRange: [number, number];
  totalDaysMin: number;
  totalDaysMax: number;
  appliedTariffPct: number;
  evftaBestTariffPct: number;
  mfnTariffPct: number;
  tariffPenaltyUsd: number;
  tariffRuleNoteVi: string;
  tariffRuleNoteEn: string;
  cifValueUsd: number;
  originComplianceUsd: number;
  oceanOrAirFreightUsd: number;
  euEtsUsd: number;
  marineInsuranceUsd: number;
  importDutyUsd: number;
  euPortBaseUsd: number;
  bcpVetFeeUsd: number;
  demurrageUsd: number;
  inlandPlugUsd: number;
  extraPhysicalBcpUsd: number;
  euInlandTruckUsd: number;
  ddpImportVatCashflowUsd: number;
  directIuuHoldCashUsd: number;
  totalDirectTradeCostUsd: number;
  totalLandedCostUsd: number;
  directTradeCostPctFob: number;
  landedCostPerKgUsd: number;
  sellerPaysUsd: number;
  buyerPaysUsd: number;
  lineItems: CostLineItem[];
  aveIuuPct: number;
  aveIuuEquivalentUsd: number;
  workingCapitalCostUsd: number;
  implicitResidualUsd: number;
  article18DestructionLossUsd: number;
  article18ReexportCostUsd: number;
  alerts: PhysicalRiskAlert[];
}

export const DEFAULT_SHIPMENT_INPUT: ShipmentInput = {
  hs6: '030487',
  originPort: 'VNSGN',
  destIso3: 'NLD',
  destPortCode: 'NLRTM',
  incoterm: 'CIF',
  equipment: '40HRF',
  netWeightTonnes: 22,
  fobValueUsd: 162800,
  rawTrack: 'TRACK_A',
  trqInQuota: true,
  useAseanCumulation: false,
  iuuRegime: 'YELLOW_CARD',
  eur1Rejected: false,
  portHoldDays: 18,
  freeTimeDays: 3,
  physicalBcpCheck: true,
  inlandPlugSeparate: false,
  includeVnInlandTruck: true,
  marketTier: 'median',
  overrideOceanUsd: null,
  overrideIsAllIn: false,
  overrideFxEurUsd: null,
};

function resolveHubs(input: ShipmentInput, country: EuMemberCountry): { originHub: PortHub; destHub: PortHub } {
  const isAir = input.equipment === 'AIR';
  const originList = isAir ? VN_AIRPORTS : VN_SEAPORTS;
  const originHub = originList.find((p) => p.code === input.originPort) || originList[0];

  const destList = isAir ? country.airports : country.seaports;
  const destHub = destList.find((p) => p.code === input.destPortCode) || destList[0];
  return { originHub, destHub };
}

function getRouteBenchmark(originHub: PortHub, cluster: DestCluster, equipment: EquipmentType) {
  const routes = freightSnapshot.reefer_routes.routes;
  const lookupOrigin = originHub.code === 'VNHPH' ? 'VNHPH' : 'VNSGN';
  const extraFeeder = originHub.code === 'VNHPH' ? 0 : originHub.feederAddUsd || 0;

  let match = routes.find(
    (r) => r.origin_port === lookupOrigin && r.dest_cluster === cluster && r.equipment === equipment
  );
  if (!match && equipment === '20RF') {
    const m40 =
      routes.find((r) => r.origin_port === lookupOrigin && r.dest_cluster === cluster && r.equipment === '40HRF') ||
      routes.find((r) => r.dest_cluster === cluster && r.equipment === '40HRF') ||
      routes[0];
    const ratio = 3300 / 5600;
    return {
      ocean: {
        min: Math.round(m40.ocean_freight_usd.min * ratio + extraFeeder * 0.7),
        median: Math.round(m40.ocean_freight_usd.median * ratio + extraFeeder * 0.7),
        max: Math.round(m40.ocean_freight_usd.max * ratio + extraFeeder * 0.7),
      },
      euEtsUsd: Math.round(m40.eu_ets_usd_median * 0.5),
      originLocalUsd: Math.round(m40.origin_local_usd_median * 0.8),
      destLocalEur: Math.round(m40.dest_local_eur_median * 0.9),
      transitDays: m40.transit_days as [number, number],
    };
  }
  if (!match) {
    match =
      routes.find((r) => r.origin_port === 'VNSGN' && r.dest_cluster === cluster && r.equipment === '40HRF') ||
      routes[0];
  }
  const hpFallbackAdd = originHub.code === 'VNHPH' && match.origin_port !== 'VNHPH' ? 200 : 0;
  const addUsd = extraFeeder + hpFallbackAdd;
  return {
    ocean: {
      min: match.ocean_freight_usd.min + addUsd,
      median: match.ocean_freight_usd.median + addUsd,
      max: match.ocean_freight_usd.max + addUsd,
    },
    euEtsUsd: match.eu_ets_usd_median,
    originLocalUsd: match.origin_local_usd_median,
    destLocalEur: match.dest_local_eur_median,
    transitDays: match.transit_days as [number, number],
  };
}

function calcTieredDemurrageEur(holdDays: number, freeDays: number, equipment: EquipmentType): number {
  if (equipment === 'AIR') return 0;
  const chargeable = Math.max(0, holdDays - freeDays);
  if (chargeable <= 0) return 0;
  const scale = equipment === '20RF' ? 0.82 : 1.0;
  let total = 0;
  for (let d = freeDays + 1; d <= holdDays; d++) {
    if (d <= 7) total += 110 * scale;
    else if (d <= 14) total += 155 * scale;
    else total += 190 * scale;
  }
  return total;
}

export function calculateShipmentTradeCost(input: ShipmentInput): ShipmentResult {
  const product = SEAFOOD_CATALOG.find((p) => p.hs6 === input.hs6) || SEAFOOD_CATALOG[0];
  const country = EU27_COUNTRIES.find((c) => c.iso3 === input.destIso3) || EU27_COUNTRIES[0];
  const { originHub, destHub } = resolveHubs(input, country);
  const fxEurUsd =
    input.overrideFxEurUsd && input.overrideFxEurUsd > 0
      ? input.overrideFxEurUsd
      : freightSnapshot.fx_ecb.eur_to_usd;

  const weightKg = Math.max(100, input.netWeightTonnes * 1000);
  const fob = Math.max(0, input.fobValueUsd);
  const effectiveCluster: DestCluster = destHub.cluster || country.cluster;

  let oceanOrAirFreightUsd = 0;
  let euEtsUsd = 0;
  let originLocalUsd = 0;
  let destLocalEur = 0;
  let transitDaysRange: [number, number] = [32, 42];
  const usingOverrideQuote = input.overrideOceanUsd !== null && input.overrideOceanUsd > 0;

  if (input.equipment === 'AIR') {
    const baseRatePerKg = weightKg >= 1000 ? 5.6 : weightKg >= 500 ? 6.2 : 7.1;
    const tierMult = input.marketTier === 'min' ? 0.85 : input.marketTier === 'max' ? 1.2 : 1.0;
    oceanOrAirFreightUsd = usingOverrideQuote
      ? input.overrideOceanUsd!
      : Math.round(weightKg * baseRatePerKg * tierMult);
    euEtsUsd = usingOverrideQuote && input.overrideIsAllIn ? 0 : Math.round(weightKg * 0.14);
    originLocalUsd = 260;
    destLocalEur = 290;
    transitDaysRange = [2, 4];
  } else {
    const bm = getRouteBenchmark(originHub, effectiveCluster, input.equipment);
    oceanOrAirFreightUsd = usingOverrideQuote ? input.overrideOceanUsd! : bm.ocean[input.marketTier];
    euEtsUsd = usingOverrideQuote && input.overrideIsAllIn ? 0 : bm.euEtsUsd;
    originLocalUsd = bm.originLocalUsd;
    destLocalEur = bm.destLocalEur;
    transitDaysRange = bm.transitDays;
  }

  const vnCertAndLoggerUsd = (product.isWild ? 185 : 110) + (input.equipment === 'AIR' ? 45 : 95);
  const vnInlandTruckUsd = input.includeVnInlandTruck
    ? input.equipment === 'AIR'
      ? 140
      : input.equipment === '20RF'
        ? 310
        : 390
    : 0;
  const originComplianceUsd = originLocalUsd + vnCertAndLoggerUsd + vnInlandTruckUsd;

  const cfValue = fob + oceanOrAirFreightUsd + euEtsUsd;
  const marineInsuranceUsd = Math.round(cfValue * 1.1 * 0.0055);
  const cifValueUsd = cfValue + marineInsuranceUsd;

  let evftaBestTariffPct = product.evfta2026Pct;
  if (product.hasTrq && input.trqInQuota) evftaBestTariffPct = 0.0;

  let appliedTariffPct = evftaBestTariffPct;
  let tariffRuleNoteVi = 'Hưởng ưu đãi thuế quan EVFTA (có C/O EUR.1 hợp lệ).';
  let tariffRuleNoteEn = 'Qualifies for preferential EVFTA duty (valid EUR.1).';

  if (product.isWild) {
    if (input.eur1Rejected) {
      appliedTariffPct = product.mfnTariffPct;
      tariffRuleNoteVi = 'Bị bác C/O EUR.1 do lỗi đối soát C/C IUU → rơi về thuế suất MFN.';
      tariffRuleNoteEn = 'EUR.1 rejected due to IUU Catch Certificate mismatch → reverts to MFN duty.';
    } else if (input.rawTrack === 'TRACK_B') {
      if (product.aseanCumulation && input.useAseanCumulation) {
        appliedTariffPct = evftaBestTariffPct;
        tariffRuleNoteVi = 'Track B (nguyên liệu ASEAN) đủ điều kiện cộng gộp xuất xứ (Protocol 1 Điều 3) → giữ ưu đãi EVFTA.';
        tariffRuleNoteEn = 'Track B qualifies under narrow ASEAN cumulation (Protocol 1 Art. 3) → retains EVFTA duty.';
      } else {
        appliedTariffPct = product.evftaFallbackCapPct ?? product.mfnTariffPct;
        tariffRuleNoteVi = 'Track B (nguyên liệu nhập khẩu) không đạt "xuất xứ thuần túy" EVFTA → mất ưu đãi EUR.1, chịu thuế MFN/trần dự phòng.';
        tariffRuleNoteEn = 'Track B (imported third-country raw material) fails EVFTA "wholly obtained" rule → forfeits EUR.1, pays MFN/fallback duty.';
      }
    } else if (product.hasTrq && !input.trqInQuota) {
      appliedTariffPct = product.evftaFallbackCapPct ?? 20.5;
      tariffRuleNoteVi = 'Vượt hạn ngạch TRQ 11.500 tấn cá ngừ đóng hộp → áp trần dự phòng 20.5% (đến 07/2027, sau đó 24% MFN).';
      tariffRuleNoteEn = 'Exceeds 11,500t canned tuna TRQ → subject to 20.5% fallback cap (until Jul 2027, then 24% MFN).';
    }
  } else if (input.eur1Rejected) {
    appliedTariffPct = product.mfnTariffPct;
    tariffRuleNoteVi = 'Thiếu/lỗi C/O EUR.1 → áp thuế MFN (dù thủy sản nuôi trồng được miễn C/C IUU).';
    tariffRuleNoteEn = 'Missing/invalid EUR.1 → reverts to MFN duty (aquaculture remains exempt from IUU C/C).';
  } else {
    tariffRuleNoteVi = 'Thủy sản nuôi trồng miễn C/C IUU (Điều 2 Quy định 1005/2008) → thông quan nhanh, hưởng trọn EVFTA.';
    tariffRuleNoteEn = 'Farmed aquaculture exempt from IUU Catch Certificates (Art. 2 Reg. 1005/2008) → full EVFTA duty access.';
  }

  const importDutyUsd = Math.round(cifValueUsd * (appliedTariffPct / 100.0));
  const bestDutyUsd = Math.round(cifValueUsd * (evftaBestTariffPct / 100.0));
  const tariffPenaltyUsd = Math.max(0, importDutyUsd - bestDutyUsd);

  const euPortBaseUsd = Math.round(destLocalEur * fxEurUsd);
  const bcpBaseEur = Math.min(633.42, Math.max(82.62, weightKg * 0.01377));
  const bcpVetFeeUsd = Math.round(bcpBaseEur * fxEurUsd);

  const effectiveHoldDays = input.portHoldDays;
  let demurrageEur = 0;
  if (input.equipment === 'AIR') {
    const chargeableAirDays = Math.max(0, effectiveHoldDays - 2);
    demurrageEur = chargeableAirDays * Math.max(85, weightKg * 0.18);
  } else {
    demurrageEur = calcTieredDemurrageEur(effectiveHoldDays, input.freeTimeDays, input.equipment);
  }
  const demurrageUsd = Math.round(demurrageEur * fxEurUsd);

  const chargeablePlugDays = Math.max(0, effectiveHoldDays - 2);
  const inlandPlugEur = input.inlandPlugSeparate && input.equipment !== 'AIR' ? chargeablePlugDays * 65 : 0;
  const inlandPlugUsd = Math.round(inlandPlugEur * fxEurUsd);

  let extraPhysicalBcpEur = 0;
  if (input.physicalBcpCheck) {
    extraPhysicalBcpEur = input.equipment === 'AIR' ? 180 + 350 + 150 : 350 + 280 + 380 + 300 + 220;
  } else if (product.isWild && input.iuuRegime === 'YELLOW_CARD' && effectiveHoldDays > 5) {
    extraPhysicalBcpEur = 240;
  }
  const extraPhysicalBcpUsd = Math.round(extraPhysicalBcpEur * fxEurUsd);

  // Inland EU trucking: skipped when flying directly into a landlocked capital airport (VIE, PRG, BUD, LUX)
  const hubInlandKm = input.equipment === 'AIR' ? 0 : destHub.inlandKm ?? country.inlandKm;
  const needsInlandEu =
    (input.equipment !== 'AIR' && country.landlocked) ||
    input.incoterm === 'DAP' ||
    input.incoterm === 'DDP';
  const inlandKm =
    input.equipment === 'AIR'
      ? needsInlandEu
        ? 45
        : 0
      : country.landlocked
        ? hubInlandKm
        : needsInlandEu
          ? Math.max(120, hubInlandKm)
          : 0;
  const euInlandTruckEur = needsInlandEu && inlandKm > 0 ? Math.round(240 + inlandKm * 2.05) : 0;
  const euInlandTruckUsd = Math.round(euInlandTruckEur * fxEurUsd);

  const ddpImportVatCashflowUsd =
    input.incoterm === 'DDP' ? Math.round((cifValueUsd + importDutyUsd) * (country.foodVatPct / 100.0)) : 0;

  const directIuuHoldCashUsd = demurrageUsd + inlandPlugUsd + extraPhysicalBcpUsd + tariffPenaltyUsd;
  const totalDirectTradeCostUsd =
    originComplianceUsd +
    oceanOrAirFreightUsd +
    euEtsUsd +
    marineInsuranceUsd +
    importDutyUsd +
    euPortBaseUsd +
    bcpVetFeeUsd +
    demurrageUsd +
    inlandPlugUsd +
    extraPhysicalBcpUsd +
    euInlandTruckUsd;

  const totalLandedCostUsd = fob + totalDirectTradeCostUsd;
  const directTradeCostPctFob = fob > 0 ? (totalDirectTradeCostUsd / fob) * 100.0 : 0;
  const landedCostPerKgUsd = totalLandedCostUsd / weightKg;

  const payerMap = (cat: CostLineItem['category']): 'SELLER' | 'BUYER' => {
    if (cat === 'goods' || cat === 'origin') return 'SELLER';
    if (cat === 'freight') return input.incoterm === 'FOB' ? 'BUYER' : 'SELLER';
    if (cat === 'tariff' || cat === 'eu_port' || cat === 'iuu_hold') {
      return input.incoterm === 'DDP' ? 'SELLER' : 'BUYER';
    }
    return 'BUYER';
  };

  const lineItems: CostLineItem[] = [
    {
      id: 'origin',
      labelVi: `Chi phí đầu VN tại ${originHub.name} (THC, NAFIQPM/TRACES, C/C, EUR.1, Logger)`,
      labelEn: `Vietnam Origin at ${originHub.code} (THC, NAFIQPM/TRACES, C/C, EUR.1, Logger)`,
      amountUsd: originComplianceUsd,
      originalCurrency: 'USD',
      originalAmount: originComplianceUsd,
      payer: payerMap('origin'),
      category: 'origin',
    },
    {
      id: 'freight',
      labelVi:
        input.equipment === 'AIR'
          ? `Cước hàng không lạnh (${originHub.code} → ${destHub.code})`
          : `Cước biển container lạnh ${input.equipment} (${originHub.code} → ${destHub.code})`,
      labelEn:
        input.equipment === 'AIR'
          ? `Air Perishable Freight (${originHub.code} → ${destHub.code})`
          : `Ocean Reefer Freight ${input.equipment} (${originHub.code} → ${destHub.code})`,
      amountUsd: oceanOrAirFreightUsd,
      originalCurrency: 'USD',
      originalAmount: oceanOrAirFreightUsd,
      payer: payerMap('freight'),
      category: 'freight',
      noteVi: usingOverrideQuote
        ? input.overrideIsAllIn
          ? 'Báo giá All-in người dùng nhập (đã gồm BAF/ETS)'
          : 'Báo giá thực tế người dùng nhập'
        : `Benchmark thị trường 12/2026 (${input.marketTier})`,
      noteEn: usingOverrideQuote
        ? input.overrideIsAllIn
          ? 'User All-in override (incl. BAF/ETS)'
          : 'User live quote override'
        : `Dec 2026 market benchmark (${input.marketTier})`,
    },
    {
      id: 'ets',
      labelVi:
        input.equipment === 'AIR'
          ? 'Phụ phí Carbon / SAF hàng không EU'
          : 'Phụ phí Carbon EU ETS & FuelEU Maritime (2026 — 100% phase-in)',
      labelEn:
        input.equipment === 'AIR'
          ? 'EU Aviation Carbon / SAF Surcharge'
          : 'EU ETS & FuelEU Maritime Carbon Surcharge (2026 — 100% phase-in)',
      amountUsd: euEtsUsd,
      originalCurrency: 'USD',
      originalAmount: euEtsUsd,
      payer: payerMap('freight'),
      category: 'freight',
      noteVi: euEtsUsd === 0 ? 'Đã gộp trong giá All-in' : 'Hệ số 1.5x–2x cho thiết bị lạnh',
      noteEn: euEtsUsd === 0 ? 'Included in All-in quote' : '1.5x–2x reefer auxiliary power multiplier',
    },
    {
      id: 'insurance',
      labelVi: 'Bảo hiểm hàng lạnh (Frozen Food Clause A — 0.55% × 110% C&F)',
      labelEn: 'Marine Cargo Insurance (Frozen Food Clause A — 0.55% × 110% C&F)',
      amountUsd: marineInsuranceUsd,
      originalCurrency: 'USD',
      originalAmount: marineInsuranceUsd,
      payer: input.incoterm === 'FOB' ? 'BUYER' : 'SELLER',
      category: 'freight',
      noteVi: 'Lưu ý: Clause A loại trừ thiệt hại do hải quan giữ hàng (Delay Exclusion)',
      noteEn: 'Note: Clause A excludes customs detention losses (Delay Exclusion)',
    },
    {
      id: 'tariff',
      labelVi: `Thuế nhập khẩu EU (${appliedTariffPct.toFixed(1)}% trên CIF)`,
      labelEn: `EU Import Duty (${appliedTariffPct.toFixed(1)}% of CIF)`,
      amountUsd: importDutyUsd,
      originalCurrency: 'USD',
      originalAmount: importDutyUsd,
      payer: payerMap('tariff'),
      category: 'tariff',
      noteVi: tariffRuleNoteVi,
      noteEn: tariffRuleNoteEn,
    },
    {
      id: 'eu_port',
      labelVi: `Phí cửa khẩu đích tại ${destHub.name} (THC, D/O, khai hải quan)`,
      labelEn: `EU Gateway Local Charges at ${destHub.name} (THC, Release, Broker)`,
      amountUsd: euPortBaseUsd,
      originalCurrency: 'EUR',
      originalAmount: destLocalEur,
      payer: payerMap('eu_port'),
      category: 'eu_port',
    },
    {
      id: 'bcp_vet',
      labelVi: 'Phí kiểm dịch thú y BCP (khung NVWA €0.01377/kg, sàn €82.62 – trần €633.42)',
      labelEn: 'EU BCP Official Veterinary Control Fee (NVWA €0.01377/kg, min €82.62 – max €633.42)',
      amountUsd: bcpVetFeeUsd,
      originalCurrency: 'EUR',
      originalAmount: Math.round(bcpBaseEur * 100) / 100,
      payer: payerMap('eu_port'),
      category: 'eu_port',
    },
    {
      id: 'demurrage',
      labelVi:
        input.equipment === 'AIR'
          ? `Phí lưu kho lạnh sân bay ${destHub.code} (${effectiveHoldDays} ngày)`
          : `Phí lưu bãi container lạnh — Demurrage (${effectiveHoldDays} ngày, miễn ${input.freeTimeDays} ngày)`,
      labelEn:
        input.equipment === 'AIR'
          ? `Airport Cold-Room Storage at ${destHub.code} (${effectiveHoldDays}d)`
          : `Reefer Port Demurrage (${effectiveHoldDays}d dwell, ${input.freeTimeDays}d free time)`,
      amountUsd: demurrageUsd,
      originalCurrency: 'EUR',
      originalAmount: Math.round(demurrageEur),
      payer: payerMap('iuu_hold'),
      category: 'iuu_hold',
      noteVi:
        input.equipment === 'AIR'
          ? 'Tính theo kg/ngày sau 48 giờ miễn lưu tại kho lạnh sân bay'
          : 'Biểu phí bậc thang cảng biển EU (ĐÃ bao gồm cắm điện & giám sát nhiệt độ)',
      noteEn:
        input.equipment === 'AIR'
          ? 'Charged per kg/day after 48h free time at EU perishable center'
          : 'Tiered EU sea-terminal tariff (plug-in electricity & monitoring INCLUDED)',
    },
  ];

  if (inlandPlugUsd > 0) {
    lineItems.push({
      id: 'inland_plug',
      labelVi: 'Phí cắm điện riêng tại cảng cạn nội địa (Inland Terminal Plug-in)',
      labelEn: 'Separate Inland Terminal Plug-in & Monitoring Fee',
      amountUsd: inlandPlugUsd,
      originalCurrency: 'EUR',
      originalAmount: Math.round(inlandPlugEur),
      payer: payerMap('iuu_hold'),
      category: 'iuu_hold',
    });
  }

  if (extraPhysicalBcpUsd > 0) {
    lineItems.push({
      id: 'bcp_physical',
      labelVi: input.physicalBcpCheck
        ? 'Phí kiểm thực tế BCP (Đảo chuyển, dỡ/đóng cont, xét nghiệm Lab, thanh tra IUU)'
        : 'Phí xử lý hồ sơ đối soát 100% IUU (CATCH / đại lý hải quan)',
      labelEn: input.physicalBcpCheck
        ? 'Physical BCP Check (Shifting, Stripping/Stuffing, Lab Test, Extra Inspector Hours)'
        : '100% IUU Documentary Verification & Broker Handling Fee',
      amountUsd: extraPhysicalBcpUsd,
      originalCurrency: 'EUR',
      originalAmount: Math.round(extraPhysicalBcpEur),
      payer: payerMap('iuu_hold'),
      category: 'iuu_hold',
    });
  }

  if (euInlandTruckUsd > 0) {
    lineItems.push({
      id: 'eu_inland',
      labelVi: `Vận tải xe lạnh nội địa EU (~${inlandKm} km từ ${destHub.code})`,
      labelEn: `EU Inland Reefer Trucking (~${inlandKm} km from ${destHub.code})`,
      amountUsd: euInlandTruckUsd,
      originalCurrency: 'EUR',
      originalAmount: euInlandTruckEur,
      payer: input.incoterm === 'DAP' || input.incoterm === 'DDP' ? 'SELLER' : 'BUYER',
      category: 'eu_port',
    });
  }

  const sellerPaysUsd = lineItems.filter((x) => x.payer === 'SELLER').reduce((s, x) => s + x.amountUsd, 0);
  const buyerPaysUsd = lineItems.filter((x) => x.payer === 'BUYER').reduce((s, x) => s + x.amountUsd, 0);

  const aveIuuPct =
    !product.isWild || input.iuuRegime === 'GREEN_CARD'
      ? 0.0
      : input.iuuRegime === 'RED_CARD'
        ? 100.0
        : product.aveIuuPct;
  const aveIuuEquivalentUsd = Math.round(fob * (aveIuuPct / 100.0));
  const extraDelayDays = Math.max(0, effectiveHoldDays - 3);
  const workingCapitalCostUsd = Math.round(fob * (0.075 / 365.0) * extraDelayDays);
  const implicitResidualUsd = Math.max(0, aveIuuEquivalentUsd - directIuuHoldCashUsd);

  const article18DestructionLossUsd = Math.round(fob + totalDirectTradeCostUsd + 4200 * fxEurUsd);
  const article18ReexportCostUsd = Math.round(
    oceanOrAirFreightUsd * 1.15 + demurrageUsd + 1800 * fxEurUsd + fob * 0.25
  );

  const totalDaysMin = transitDaysRange[0] + effectiveHoldDays;
  const totalDaysMax = transitDaysRange[1] + effectiveHoldDays;
  const alerts: PhysicalRiskAlert[] = [];

  if (product.isWild && input.iuuRegime === 'RED_CARD') {
    alerts.push({
      severity: 'critical',
      code: 'RED_CARD_BAN',
      titleVi: 'Lệnh cấm nhập khẩu (Thẻ Đỏ IUU — Điều 18)',
      titleEn: 'EU Import Prohibition (IUU Red Card — Article 18)',
      detailVi: 'Mọi lô hàng thủy sản khai thác tự nhiên mang cờ Việt Nam bị cấm nhập khẩu vào EU27. Chỉ hàng nuôi trồng được miễn trừ.',
      detailEn: 'All wild-caught marine products from Vietnamese vessels are prohibited from entering EU27. Only farmed aquaculture remains exempt.',
    });
  }

  if (totalDaysMax > product.maxSafeTotalDays) {
    alerts.push({
      severity: 'critical',
      code: 'SHELF_LIFE_CLIFF',
      titleVi: `Vượt ngưỡng an toàn vật lý (${totalDaysMin}–${totalDaysMax} ngày vs giới hạn ${product.maxSafeTotalDays} ngày)`,
      titleEn: `Physical Shelf-Life Cliff Exceeded (${totalDaysMin}–${totalDaysMax}d vs ${product.maxSafeTotalDays}d limit)`,
      detailVi:
        product.tempClass === 'chilled_fresh'
          ? 'Hàng tươi/ướp lạnh không thể chịu thời gian lưu cảng kéo dài. Bắt buộc đi đường hàng không (Air) tới AMS/FRA/CDG và nộp trước hồ sơ CATCH 4 giờ trước hạ cánh.'
          : 'Tổng hành trình + lưu cảng dài gây cháy lạnh (freezer burn), sai lệch tỷ lệ mạ băng (glazing) và nguy cơ vi phạm điều khoản còn 70–75% hạn sử dụng của siêu thị EU.',
      detailEn:
        product.tempClass === 'chilled_fresh'
          ? 'Fresh/chilled seafood cannot survive extended detention. Switch to Air Freight (AMS/FRA/CDG) with 4h pre-arrival CATCH submission.'
          : 'Extended transit + BCP hold risks freezer burn, glazing deviation, and breach of EU retail remaining shelf-life clauses (70–75%).',
    });
  }

  if (product.histamineRisk && (effectiveHoldDays >= 10 || input.physicalBcpCheck)) {
    alerts.push({
      severity: 'warning',
      code: 'HISTAMINE_EXCURSION',
      titleVi: 'Rủi ro sinh độc tố Histamine & đứt chuỗi lạnh khi kiểm hóa',
      titleEn: 'Histamine (Scombrotoxin) & Cold-Chain Breakage Risk',
      detailVi: 'Cá ngừ và cá nổi dễ tăng Histamine khi rút điện đảo chuyển hoặc mở cửa container tại BCP. Cần gắn Data Logger liên tục để phòng cảnh báo RASFF.',
      detailEn: 'Tuna and scombroid species develop histamine rapidly during BCP unplugging/door-opening. Continuous IoT loggers are essential against RASFF alerts.',
    });
  }

  if (product.spsBivalveRisk) {
    alerts.push({
      severity: 'warning',
      code: 'SPS_BIVALVE',
      titleVi: 'Rủi ro SPS đặc thù cho nhuyễn thể 2 mảnh vỏ (EU Reg. 2019/627)',
      titleEn: 'Bivalve Mollusc SPS Risk (EU Reg. 2019/627)',
      detailVi: 'Nghêu/sò bắt buộc thu hoạch từ vùng được EU công nhận (Class A/B) và xét nghiệm độc tố tảo biển, kim loại nặng. Mã mở rộng này không dùng AVE IUU của Ver4.',
      detailEn: 'Clams and cockles require EU-listed harvesting areas and biotoxin/heavy-metal clearance beyond IUU rules.',
    });
  }

  if (input.equipment === 'AIR') {
    alerts.push({
      severity: 'info',
      code: 'AIR_ICS2_CATCH',
      titleVi: 'Quy định tuyến Hàng không: Nộp trước CATCH 4 giờ + Khai báo an ninh ICS2',
      titleEn: 'Air Cargo Mandate: 4h Pre-Arrival CATCH + EU ICS2 Release 2',
      detailVi: 'Theo Điều 16(1) Quy định 1005/2008, hàng không chỉ cần nộp C/C trước 4 giờ (thay vì 72 giờ đường biển), kèm khai báo ICS2 trước khi xếp hàng và chuẩn đóng gói IATA PCR.',
      detailEn: 'Under Art. 16(1) Reg. 1005/2008, air freight requires 4h pre-arrival CATCH filing (vs 72h sea), plus mandatory EU ICS2 pre-loading security filing and IATA PCR cold packaging.',
    });
  } else if (product.isWild && input.iuuRegime === 'YELLOW_CARD') {
    alerts.push({
      severity: 'info',
      code: 'EU_CATCH_2026',
      titleVi: 'Bắt buộc nộp Catch Certificate điện tử trên EU CATCH (từ 10/01/2026)',
      titleEn: 'Mandatory Digital EU CATCH Submission (Effective Jan 10, 2026)',
      detailVi: 'Theo Quy định (EU) 2023/2842, hồ sơ eCDT VN phải khớp 100% dữ liệu VMS, nhật ký khai thác và khối lượng bốc dỡ trước khi tàu cập cảng 72 giờ.',
      detailEn: 'Under Reg. (EU) 2023/2842, electronic eCDT records must reconcile VMS tracks, logbooks, and landing weights 72h prior to sea arrival.',
    });
  }

  return {
    product,
    country,
    originHub,
    destHub,
    fxEurUsd,
    usingOverrideQuote,
    accuracyBandPct: usingOverrideQuote ? [5, 8] : [15, 25],
    transitDaysRange,
    totalDaysMin,
    totalDaysMax,
    appliedTariffPct,
    evftaBestTariffPct,
    mfnTariffPct: product.mfnTariffPct,
    tariffPenaltyUsd,
    tariffRuleNoteVi,
    tariffRuleNoteEn,
    cifValueUsd,
    originComplianceUsd,
    oceanOrAirFreightUsd,
    euEtsUsd,
    marineInsuranceUsd,
    importDutyUsd,
    euPortBaseUsd,
    bcpVetFeeUsd,
    demurrageUsd,
    inlandPlugUsd,
    extraPhysicalBcpUsd,
    euInlandTruckUsd,
    ddpImportVatCashflowUsd,
    directIuuHoldCashUsd,
    totalDirectTradeCostUsd,
    totalLandedCostUsd,
    directTradeCostPctFob,
    landedCostPerKgUsd,
    sellerPaysUsd,
    buyerPaysUsd,
    lineItems,
    aveIuuPct,
    aveIuuEquivalentUsd,
    workingCapitalCostUsd,
    implicitResidualUsd,
    article18DestructionLossUsd,
    article18ReexportCostUsd,
    alerts,
  };
}

export function runThreeQuickScenarios(base: ShipmentInput) {
  const prod = SEAFOOD_CATALOG.find((p) => p.hs6 === base.hs6) || SEAFOOD_CATALOG[0];
  const best = calculateShipmentTradeCost({
    ...base,
    iuuRegime: 'GREEN_CARD',
    portHoldDays: 3,
    physicalBcpCheck: false,
    eur1Rejected: false,
  });
  const yellow = calculateShipmentTradeCost({
    ...base,
    iuuRegime: 'YELLOW_CARD',
    portHoldDays: prod.isWild ? 18 : 3,
    physicalBcpCheck: prod.isWild,
    eur1Rejected: false,
  });
  const stress = calculateShipmentTradeCost({
    ...base,
    iuuRegime: 'YELLOW_CARD',
    portHoldDays: prod.isWild ? 21 : 10,
    physicalBcpCheck: true,
    eur1Rejected: true,
  });
  return { best, yellow, stress };
}
