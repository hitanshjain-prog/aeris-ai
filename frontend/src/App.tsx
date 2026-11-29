import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  CalendarCheck,
  Compass,
  Leaf,
  Menu,
  PlayCircle,
  Settings,
  Shield,
  Wind,
  X,
} from 'lucide-react';
import { DemoWalkthroughModal } from './components/DemoWalkthroughModal';
import { AirShieldHome } from './pages/AirShieldHome';
import { CopilotPage } from './pages/CopilotPage';
import { EcoSwitchPage } from './pages/EcoSwitchPage';
import { ImpactCommunityPage } from './pages/ImpactCommunityPage';
import { LifeSyncPlanner } from './pages/LifeSyncPlanner';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { ProfileAlertsPage } from './pages/ProfileAlertsPage';
import {
  AlertItem,
  CommunityState,
  DemoCityId,
  EcoSwitchOption,
  EnvironmentalSnapshot,
  ImpactSummary,
  PlannerItem,
  SafetyEvaluation,
  TimeBlock,
  UserProfile,
} from './types/aeris';
import { api } from './utils/api';

const NAV_ITEMS = [
  { id: 'overview', label: 'Air Intelligence', icon: Compass },
  { id: 'planner', label: 'LifeSync AI', icon: CalendarCheck },
  { id: 'airshield', label: 'AirShield Home', icon: Shield },
  { id: 'ecoswitch', label: 'EcoSwitch AI', icon: Leaf },
  { id: 'copilot', label: 'AERIS Copilot', icon: Bot },
  { id: 'impact', label: 'ImpactX & Pulse', icon: BarChart3 },
  { id: 'profile', label: 'Profile & Alerts', icon: Settings },
];

export function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [env, setEnv] = useState<EnvironmentalSnapshot | null>(null);
  const [safety, setSafety] = useState<SafetyEvaluation | null>(null);
  const [planner, setPlanner] = useState<PlannerItem[]>([]);
  const [ecoOptions, setEcoOptions] = useState<EcoSwitchOption[]>([]);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);
  const [community, setCommunity] = useState<CommunityState | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const loadAll = async () => {
    try {
      const [p, e, pl, eco, imp, com, al] = await Promise.all([
        api.getProfile(),
        api.getEnvironment(),
        api.getPlanner(),
        api.getEcoSwitch(),
        api.getImpact(),
        api.getCommunity(),
        api.getAlerts(),
      ]);
      setProfile(p);
      setEnv(e.environment);
      setSafety(e.safety);
      setPlanner(pl.items);
      setEcoOptions(eco.options);
      setImpact(imp);
      setCommunity(com);
      setAlerts(al.alerts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleScenarioSwitch = async (cityId: DemoCityId | 'live') => {
    setSwitching(true);
    try {
      const res = await api.switchScenario(cityId);
      setProfile(res.profile);
      setEnv(res.environment);
      setPlanner(res.planner);
      const [e, eco] = await Promise.all([api.getEnvironment(), api.getEcoSwitch()]);
      setSafety(e.safety);
      setEcoOptions(eco.options);
    } finally {
      setSwitching(false);
    }
  };

  const handleUpdatePlannerStatus = async (
    id: string,
    status: 'pending' | 'completed' | 'skipped'
  ) => {
    const res = await api.updatePlannerStatus(id, status);
    setPlanner((prev) => prev.map((item) => (item.id === id ? res.item : item)));
    setProfile(res.profile);
    const imp = await api.getImpact();
    setImpact(imp);
  };

  const handleRegeneratePlanner = async () => {
    const res = await api.regeneratePlanner();
    setPlanner(res.items);
    setSafety(res.safety);
  };

  const handleAddCustomPlanner = async (payload: {
    timeBlock: TimeBlock;
    timeSlot: string;
    title: string;
    detail: string;
  }) => {
    const created = await api.addCustomPlanner(payload);
    setPlanner((prev) => [...prev, created]);
  };

  const handleAdoptEcoSwitch = async (opt: EcoSwitchOption) => {
    const res = await api.adoptEcoSwitch({
      actionTitle: opt.alternativeAction,
      category: opt.category === 'commute' ? 'commute' : opt.category === 'energy' ? 'energy' : 'reusables',
      co2AvoidedKg: opt.co2AvoidedKgPerWeek,
      energySavedKwh: opt.energySavedKwhPerWeek,
      sustainableTripsCount: opt.category === 'commute' ? 3 : 0,
      reusableSwapsCount: opt.category === 'reusables' ? 5 : 0,
      methodologyNote: `${opt.assumptions} (${opt.emissionFactorSource})`,
    });
    setImpact(res.summary);
  };

  const handleSaveProfile = async (updated: Partial<UserProfile>) => {
    const saved = await api.updateProfile(updated);
    setProfile(saved);
    const [pl, eco] = await Promise.all([api.regeneratePlanner(), api.getEcoSwitch()]);
    setPlanner(pl.items);
    setEcoOptions(eco.options);
  };

  if (loading || !profile || !env || !safety || !impact || !community) {
    return (
      <div className="min-h-screen bg-[#0B2B22] text-white flex flex-col items-center justify-center gap-3">
        <Wind className="w-10 h-10 text-[#A8E6CF] animate-pulse" />
        <div className="text-lg font-bold tracking-tight">AERIS AI</div>
        <div className="text-xs text-[#A8E6CF]/80">
          Initializing Environmental Intelligence Engine...
        </div>
      </div>
    );
  }

  const unreadAlerts = alerts.filter((a) => !a.read).length;

  return (
    <div className="min-h-screen flex bg-[#F8FAF9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#0B2B22] text-white shrink-0">
        <div className="p-6 border-b border-[#1E5947]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#A8E6CF] text-[#0B2B22] flex items-center justify-center font-extrabold">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-base tracking-tight">AERIS AI</div>
              <div className="text-[10px] text-[#A8E6CF] uppercase tracking-wider">
                Environmental OS
              </div>
            </div>
          </div>
          <p className="text-[11px] text-emerald-200/75 mt-3 leading-snug">
            Understand Your Air. Adapt Your Life. Protect Your Tomorrow.
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#A8E6CF] text-[#0B2B22]'
                    : 'text-emerald-100/85 hover:bg-[#10382C] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === 'profile' && unreadAlerts > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono-data">
                    {unreadAlerts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E5947]">
          <button
            onClick={() => setDemoModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#164A3B] hover:bg-[#1E5947] text-[#A8E6CF] text-xs font-bold transition cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
            Hackathon Demo Guide
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0B2B22] text-white p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <span className="font-extrabold text-base">AERIS AI</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1 flex-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                      activeTab === item.id
                        ? 'bg-[#A8E6CF] text-[#0B2B22]'
                        : 'text-emerald-100 hover:bg-[#10382C]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Live/Demo Scenario Switcher */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E2ECE7] px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#DCE8E2] text-[#0B2B22]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs font-bold text-[#0B2B22]">
                {profile.name} · {env.location.city}
              </div>
              <div className="text-[11px] text-[#4A6B5D]">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'delhi', label: 'Delhi Smog' },
                { id: 'pune', label: 'Pune Urban' },
                { id: 'mumbai', label: 'Mumbai Traffic' },
                { id: 'bengaluru', label: 'Bengaluru' },
                { id: 'live', label: 'Live Open-Meteo' },
              ] as const
            ).map((sc) => {
              const isSelected =
                sc.id === 'live' ? !profile.demoScenario : profile.demoScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  disabled={switching}
                  onClick={() => handleScenarioSwitch(sc.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B2B22] text-white'
                      : 'bg-[#F3F8F5] text-[#10382C] hover:bg-[#E2ECE7]'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewDashboard
              env={env}
              safety={safety}
              profile={profile}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'planner' && (
            <LifeSyncPlanner
              items={planner}
              safety={safety}
              onUpdateStatus={handleUpdatePlannerStatus}
              onRegenerate={handleRegeneratePlanner}
              onAddCustom={handleAddCustomPlanner}
            />
          )}
          {activeTab === 'airshield' && <AirShieldHome />}
          {activeTab === 'ecoswitch' && (
            <EcoSwitchPage options={ecoOptions} onAdopt={handleAdoptEcoSwitch} />
          )}
          {activeTab === 'copilot' && <CopilotPage />}
          {activeTab === 'impact' && (
            <ImpactCommunityPage
              impact={impact}
              community={community}
              onToggleChallenge={async (id) => {
                const updated = await api.toggleChallenge(id);
                setCommunity(updated);
              }}
            />
          )}
          {activeTab === 'profile' && (
            <ProfileAlertsPage
              profile={profile}
              alerts={alerts}
              onSaveProfile={handleSaveProfile}
              onMarkAlertRead={async (id) => {
                const res = await api.markAlertRead(id);
                setAlerts(res.alerts);
              }}
            />
          )}
        </main>
      </div>

      <DemoWalkthroughModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        onSelectScenario={handleScenarioSwitch}
        onNavigate={setActiveTab}
      />
    </div>
  );
}

export default App;
