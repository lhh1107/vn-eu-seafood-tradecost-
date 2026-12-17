import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Calculator, Globe2, Columns2, BookOpenCheck, Languages, Sun, Moon } from 'lucide-react';
import freightSnapshot from './data/freight_snapshot_latest.json';
import { BusinessCalculator } from './components/BusinessCalculator';
import { CompareMode } from './components/CompareMode';
import { PolicySimulator } from './components/PolicySimulator';
import { LegalLibrary } from './components/LegalLibrary';
import { type ThemeMode } from './components/ui/Primitives';
import { BlurFade, TelemetryMarquee } from './components/ui/MagicEffects';
import { COPY, type Lang } from './lib/i18n';
import { DEFAULT_SHIPMENT_INPUT, type ShipmentInput } from './lib/tradeCostEngine';
import { cn } from './lib/utils';

type TabId = 'business' | 'compare' | 'policy' | 'legal';
const DRAFT_KEY = 'vnm_eu_seafood_tradecost_draft_v1';
const THEME_KEY = 'vnm_eu_theme';

export default function App() {
  const [lang, setLang] = useState<Lang>('vi');
  const [activeTab, setActiveTab] = useState<TabId>('business');
  const [draftSaved, setDraftSaved] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [shipmentInput, setShipmentInput] = useState<ShipmentInput>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) return { ...DEFAULT_SHIPMENT_INPUT, ...JSON.parse(raw) };
    } catch {
      // Ignore unavailable storage
    }
    return DEFAULT_SHIPMENT_INPUT;
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(shipmentInput));
      setDraftSaved(true);
      setTimeout(() => setDraftSaved(false), 2500);
    } catch {
      // Ignore storage errors
    }
  };

  const t = COPY[lang];

  const telemetryItems = [
    { label: 'ECB EUR/USD', value: `${freightSnapshot.fx_ecb.eur_to_usd} (${freightSnapshot.fx_ecb.date})` },
    { label: 'WCI SHA–RTM 40\'', value: `$${freightSnapshot.public_indices_reference.drewry_wci_shanghai_rotterdam_40dry_usd.toLocaleString()}` },
    { label: 'WCI SHA–GOA 40\'', value: `$${freightSnapshot.public_indices_reference.drewry_wci_shanghai_genoa_40dry_usd.toLocaleString()}` },
    { label: 'FBX11 N.EU', value: `$${freightSnapshot.public_indices_reference.fbx11_asia_north_europe_40dry_usd.toLocaleString()}` },
    { label: 'EU ETS 2026 REEFER', value: '€222–255 / 40\'HRF' },
    { label: 'NVWA BCP FEE', value: '€0.01377/kg (€82.62–€633.42)' },
    { label: 'VER4 IUU AVE', value: '+20.87% (Tuna +20.57% | Crab +21.19%)' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-chart-paper">
      {/* Editorial Top Masthead */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-card)]/92 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Signature */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--brand-ink)] text-[var(--bg-card)] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <h1 className="font-editorial text-lg sm:text-xl font-bold tracking-tight text-[var(--text-main)] truncate">
                  {t.brandTitle}
                </h1>
                <span className="hidden sm:inline-block rounded bg-[var(--brand-signal)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-white">
                  2026
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] hidden md:block truncate">
                {lang === 'vi'
                  ? 'Hải trình Container Lạnh, Landed Cost & Mô phỏng Chính sách IUU–EVFTA'
                  : 'Reefer Freight, Landed Cost & IUU–EVFTA Policy Intelligence'}
              </p>
            </div>
          </div>

          {/* Center Animated Pill Navigation (Desktop) */}
          <nav className="hidden lg:flex items-center relative rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-soft)]">
            {(
              [
                { id: 'business' as TabId, label: lang === 'vi' ? 'Tính cước & Landed Cost' : 'Freight & Landed Cost', icon: <Calculator className="w-3.5 h-3.5" /> },
                { id: 'compare' as TabId, label: t.tabCompare, icon: <Columns2 className="w-3.5 h-3.5" /> },
                { id: 'policy' as TabId, label: lang === 'vi' ? 'Mô phỏng Chính sách (Ver4)' : 'Policy GE Simulator', icon: <Globe2 className="w-3.5 h-3.5" /> },
                { id: 'legal' as TabId, label: lang === 'vi' ? 'Văn bản Pháp lý' : 'Legal Library', icon: <BookOpenCheck className="w-3.5 h-3.5" /> },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'cursor-pointer relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    active ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="mainNavPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-[var(--bg-card)] shadow-xs border border-[var(--border-soft)]"
                    />
                  )}
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Theme Toggle + Language Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((m) => (m === 'light' ? 'dark' : 'light'))}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors"
              aria-label="Toggle light or dark theme"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
                  <span className="hidden sm:inline">{lang === 'vi' ? 'Tối' : 'Dark'}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--brand-brass)]" />
                  <span className="hidden sm:inline">{lang === 'vi' ? 'Sáng' : 'Light'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--brand-signal)] transition-colors"
              aria-label="Toggle language"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--brand-signal)]" />
              {lang === 'vi' ? 'VI' : 'EN'}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Nav */}
        <div className="lg:hidden max-w-7xl mx-auto px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'business' as TabId, label: lang === 'vi' ? 'Tính cước' : 'Calculator', icon: <Calculator className="w-3.5 h-3.5" /> },
              { id: 'compare' as TabId, label: lang === 'vi' ? 'So sánh' : 'Compare', icon: <Columns2 className="w-3.5 h-3.5" /> },
              { id: 'policy' as TabId, label: lang === 'vi' ? 'Chính sách Ver4' : 'Policy Ver4', icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: 'legal' as TabId, label: lang === 'vi' ? 'Pháp lý' : 'Legal', icon: <BookOpenCheck className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'cursor-pointer inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap border',
                activeTab === tab.id
                  ? 'bg-[var(--brand-ink)] text-[var(--bg-card)] border-transparent'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-sub)] border-[var(--border-soft)]'
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Live Maritime Market Telemetry Marquee */}
      <TelemetryMarquee items={telemetryItems} />

      {/* Main Content with Smooth BlurFade Transitions */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'business' && (
            <BlurFade key="tab-business">
              <BusinessCalculator
                lang={lang}
                theme={theme}
                input={shipmentInput}
                onChange={setShipmentInput}
                onSaveDraft={handleSaveDraft}
                draftSaved={draftSaved}
              />
            </BlurFade>
          )}
          {activeTab === 'compare' && (
            <BlurFade key="tab-compare">
              <CompareMode lang={lang} theme={theme} baseInput={shipmentInput} />
            </BlurFade>
          )}
          {activeTab === 'policy' && (
            <BlurFade key="tab-policy">
              <PolicySimulator lang={lang} theme={theme} />
            </BlurFade>
          )}
          {activeTab === 'legal' && (
            <BlurFade key="tab-legal">
              <LegalLibrary lang={lang} />
            </BlurFade>
          )}
        </AnimatePresence>
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[var(--border-soft)] bg-[var(--bg-card)]/70 py-4 px-4 sm:px-6 text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            {lang === 'vi'
              ? 'Ver4 (CEPII BACI 2012–2023, EVFTA Annex 2-A) • Snapshot 12/2026, ECB API, NVWA & Rotterdam Reefer Tariffs.'
              : 'Ver4 (CEPII BACI 2012–2023, EVFTA Annex 2-A) • Dec 2026 Snapshot, ECB API, NVWA & Rotterdam Reefer Tariffs.'}
          </span>
          <span className="font-mono-num">Client-side • 100% Local Privacy</span>
        </div>
      </footer>
    </div>
  );
}
