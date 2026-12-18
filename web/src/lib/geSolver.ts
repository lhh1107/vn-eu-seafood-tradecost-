import ver4Data from '../data/ver4_model_data.json';

export type GeScenarioId = 1 | 2 | 3;

export interface GeParams {
  scenario: GeScenarioId;
  theta: number;    // Trade elasticity (default 3.5550)
  etaS: number;     // Fleet supply elasticity (0 = strict binding TAC, 1 = open access)
  sVnm: number;     // Vietnam domestic absorption share (default 0.5705)
  lwe: number;      // Live-weight conversion factor (default 2.10)
}

export interface PartnerTradeDelta {
  region: string;
  baseMusd: number;
  newMusd: number;
  deltaMusd: number;
  deltaPct: number;
}

export interface RegionWelfareDelta {
  region: string;
  sectorPct: number;
  macroPct: number;
}

export interface GeOutcome {
  vnmEuBase: number;
  vnmEuNew: number;
  tradeGrowthPct: number;
  vnmWelfareSectorPct: number;
  vnmWelfareMacroPct: number;
  eu27WelfareSectorPct: number;
  usaWelfareSectorPct: number;
  chnWelfareSectorPct: number;
  wHatVnm: number;
  nonEuReallocMusd: number;
  chnReallocMusd: number;
  iterations: number;
  exportsByPartner: PartnerTradeDelta[];
  welfareByRegion: RegionWelfareDelta[];
  // Bioeconomic MSY metrics
  pLandedUsdPerTon: number;
  incrementalCatchTonnes: number;
  netFleetCatchTonnes: number;
  totalCatchMt: number;
  netFleetTotalCatchMt: number;
  pctBioMsyMean: number;    // 2.45M t
  pctBioMsyUpper: number;   // 2.63M t
  pctPolicyTac2030: number; // 2.80M t
  pctPeakCap: number;       // 3.80M t
}

export interface GeComparisonResult {
  tacRegime: GeOutcome;    // eta_s = 0.0 (Strict Binding TAC)
  activeRegime: GeOutcome; // User-selected eta_s
  aveOverallPct: number;
  aveTunaPct: number;
  aveCephPct: number;
  aveCrabPct: number;
}

const REGIONS = ver4Data.ge_9region.regions;
const ALPHA_VEC = ver4Data.ge_9region.alpha_vec;
const X_BASE_DEFAULT = ver4Data.ge_9region.X_base_2023_musd;
const VNM_TOT_EXP_2023 = ver4Data.ge_9region.vnm_tot_exp_2023_musd;
const PARAMS = ver4Data.econometric_params;

function solveGeCore(
  XBase: number[][],
  dTauVnmEu: number,
  theta: number,
  alphaVec: number[],
  etaS: number,
  lwe: number
): GeOutcome {
  const N = REGIONS.length;
  const EBase = new Array<number>(N).fill(0);
  const YBase = new Array<number>(N).fill(0);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      YBase[i] += XBase[i][j];
      EBase[j] += XBase[i][j];
    }
  }
  const piBase: number[][] = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => XBase[i][j] / EBase[j])
  );

  let wHat = new Array<number>(N).fill(1.0);
  let piPrime: number[][] = piBase;
  let ENew = [...EBase];
  let iterations = 0;

  for (let iter = 1; iter <= 10000; iter++) {
    iterations = iter;
    const num: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    const denom = new Array<number>(N).fill(0);

    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const dTau = i === 0 && j === 1 ? dTauVnmEu : 1.0;
        const val = piBase[i][j] * Math.pow(wHat[i] * dTau, -theta);
        num[i][j] = val;
        denom[j] += val;
      }
    }

    piPrime = Array.from({ length: N }, (_, i) =>
      Array.from({ length: N }, (_, j) => num[i][j] / denom[j])
    );

    ENew = Array.from({ length: N }, (_, j) => (1.0 + alphaVec[j] * (wHat[j] - 1.0)) * EBase[j]);
    const YNew = new Array<number>(N).fill(0);
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let j = 0; j < N; j++) s += piPrime[i][j] * ENew[j];
      YNew[i] = s;
    }

    const expPow = 1.0 / (1.0 + theta + etaS);
    const wNewRaw = Array.from({ length: N }, (_, i) =>
      wHat[i] * Math.pow(YNew[i] / (Math.pow(wHat[i], 1.0 + etaS) * YBase[i]), expPow)
    );
    const numeraire = wNewRaw[3]; // USA index = 3
    const wNew = wNewRaw.map((w) => w / numeraire);

    let maxDiff = 0;
    for (let i = 0; i < N; i++) {
      const d = Math.abs(wNew[i] - wHat[i]);
      if (d > maxDiff) maxDiff = d;
    }
    wHat = wNew;
    if (maxDiff < 1e-9) break;
  }

  const XPrime: number[][] = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => piPrime[i][j] * ENew[j])
  );

  const welfSec = Array.from({ length: N }, (_, i) =>
    (Math.pow(piPrime[i][i] / piBase[i][i], -1.0 / theta) - 1.0) * 100.0
  );
  const welfMac = Array.from({ length: N }, (_, i) =>
    (Math.pow(piPrime[i][i] / piBase[i][i], -alphaVec[i] / theta) - 1.0) * 100.0
  );

  const vnmEuBase = XBase[0][1];
  const vnmEuNew = XPrime[0][1];
  const tradeGrowthPct = ((vnmEuNew - vnmEuBase) / vnmEuBase) * 100.0;
  const chnReallocMusd = XPrime[0][2] - XBase[0][2];

  const vnmRowPrime = XPrime[0].reduce((a, b) => a + b, 0);
  const vnmRowBase = XBase[0].reduce((a, b) => a + b, 0);
  const nonEuReallocMusd =
    vnmRowPrime - XPrime[0][0] - XPrime[0][1] - (vnmRowBase - XBase[0][0] - XBase[0][1]);

  const exportsByPartner: PartnerTradeDelta[] = REGIONS.map((region, j) => {
    const baseMusd = XBase[0][j];
    const newMusd = XPrime[0][j];
    const deltaMusd = newMusd - baseMusd;
    const deltaPct = baseMusd > 0 ? (deltaMusd / baseMusd) * 100.0 : 0;
    return { region, baseMusd, newMusd, deltaMusd, deltaPct };
  });

  const welfareByRegion: RegionWelfareDelta[] = REGIONS.map((region, i) => ({
    region,
    sectorPct: welfSec[i],
    macroPct: welfMac[i],
  }));

  const pLanded = PARAMS.p_product_usd_t / lwe;
  const incCatchTonnes = etaS === 0 ? 0 : ((vnmEuNew - vnmEuBase) * 1e6) / pLanded;
  const netFleetCatchTonnes =
    etaS === 0 ? 0 : ((Math.pow(wHat[0], etaS) - 1.0) * YBase[0] * 1e6) / pLanded;
  const totalCatchMt = PARAMS.base_catch_mt + incCatchTonnes / 1e6;
  const netFleetTotalCatchMt = PARAMS.base_catch_mt + netFleetCatchTonnes / 1e6;

  return {
    vnmEuBase,
    vnmEuNew,
    tradeGrowthPct,
    vnmWelfareSectorPct: welfSec[0],
    vnmWelfareMacroPct: welfMac[0],
    eu27WelfareSectorPct: welfSec[1],
    chnWelfareSectorPct: welfSec[2],
    usaWelfareSectorPct: welfSec[3],
    wHatVnm: wHat[0],
    nonEuReallocMusd,
    chnReallocMusd,
    iterations,
    exportsByPartner,
    welfareByRegion,
    pLandedUsdPerTon: pLanded,
    incrementalCatchTonnes: incCatchTonnes,
    netFleetCatchTonnes,
    totalCatchMt,
    netFleetTotalCatchMt,
    pctBioMsyMean: (totalCatchMt / PARAMS.msy_ceilings_mt.rimf_bio_msy_mean) * 100.0,
    pctBioMsyUpper: (totalCatchMt / PARAMS.msy_ceilings_mt.rimf_bio_msy_upper) * 100.0,
    pctPolicyTac2030: (totalCatchMt / PARAMS.msy_ceilings_mt.policy_tac_2030) * 100.0,
    pctPeakCap: (totalCatchMt / PARAMS.msy_ceilings_mt.historical_peak_cap) * 100.0,
  };
}

export function runNestedGeSimulation(params: GeParams): GeComparisonResult {
  const { scenario, theta, etaS, sVnm, lwe } = params;

  // Deep copy matrix and recalibrate Vietnam internal absorption if sVnm changed
  const XMat = X_BASE_DEFAULT.map((row) => [...row]);
  if (Math.abs(sVnm - 0.5705) > 1e-6) {
    XMat[0][0] = VNM_TOT_EXP_2023 * (sVnm / (1.0 - sVnm));
  }

  let dTauVnmEu = 1.0;
  if (scenario === 1) {
    dTauVnmEu = Math.pow(Math.exp(PARAMS.shock_log_sc1), -1.0 / theta);
  } else if (scenario === 2) {
    dTauVnmEu = 100.0;
  } else {
    const sh3 = -PARAMS.b_es_2023 + theta * PARAMS.lntar_vnm_2023;
    dTauVnmEu = Math.pow(Math.exp(sh3), -1.0 / theta);
  }

  const tacRegime = solveGeCore(XMat, dTauVnmEu, theta, ALPHA_VEC, 0.0, lwe);
  const activeRegime =
    Math.abs(etaS) < 1e-6 ? tacRegime : solveGeCore(XMat, dTauVnmEu, theta, ALPHA_VEC, etaS, lwe);

  // Recompute AVEs dynamically with user theta
  const spTheta = Math.abs(theta - PARAMS.theta_endo) < 1e-3 ? PARAMS.theta_het : theta;
  const aveOverallPct = (Math.exp(-PARAMS.b_att_m1 / theta) - 1.0) * 100.0;
  const aveTunaPct = (Math.exp(-PARAMS.ave_by_species.tuna.att_log / spTheta) - 1.0) * 100.0;
  const aveCephPct = (Math.exp(-PARAMS.ave_by_species.ceph.att_log / spTheta) - 1.0) * 100.0;
  const aveCrabPct = (Math.exp(-PARAMS.ave_by_species.crab.att_log / spTheta) - 1.0) * 100.0;

  return {
    tacRegime,
    activeRegime,
    aveOverallPct,
    aveTunaPct,
    aveCephPct,
    aveCrabPct,
  };
}
