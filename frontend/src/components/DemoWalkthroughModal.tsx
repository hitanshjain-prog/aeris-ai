import { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, X } from 'lucide-react';

interface DemoWalkthroughModalProps {
  open: boolean;
  onClose: () => void;
  onSelectScenario: (city: 'delhi' | 'pune' | 'mumbai' | 'bengaluru') => Promise<void>;
  onNavigate: (tab: string) => void;
}

const STEPS = [
  {
    step: 1,
    title: 'Morning Opening — Severe Winter Smog',
    desc: 'The Sharma family opens AERIS AI in Delhi (Rohini). Switch to the Delhi Severe Winter Smog scenario to inspect live-style telemetry.',
    tab: 'overview',
    actionLabel: 'Activate Delhi Smog Scenario',
    city: 'delhi' as const,
  },
  {
    step: 2,
    title: 'Environmental & Pollution Interpretation',
    desc: 'AERIS AI explains why AQI is 388 (calm 3.2 km/h wind + 84% humidity trapping PM2.5 at 238 µg/m³) and enforces CPCB safety guardrails.',
    tab: 'overview',
  },
  {
    step: 3,
    title: 'Personalised LifeSync AI Daily Plan',
    desc: 'View how LifeSync AI automatically shifts morning walks indoors, recommends Metro + N95 for the 14 km commute, and schedules night bedroom air prep.',
    tab: 'planner',
  },
  {
    step: 4,
    title: 'AirShield Home — Room Protection',
    desc: 'Inspect room-by-room ventilation advice (e.g. Kitchen exhaust & keeping traffic-facing windows sealed) with transparent sensor disclaimers.',
    tab: 'airshield',
  },
  {
    step: 5,
    title: 'EcoSwitch AI — Commute & Energy Alternatives',
    desc: 'Compare switching 3 days/week to Metro vs solo car, note how cycling is paused by AQI safety rules, and adopt an action into ImpactX.',
    tab: 'ecoswitch',
  },
  {
    step: 6,
    title: 'ImpactX & Community Pulse Update',
    desc: 'See how completed planner tasks and adopted EcoSwitches update the household CO2e & kWh ledger and privacy-preserving neighbourhood challenges.',
    tab: 'impact',
  },
];

export function DemoWalkthroughModal({
  open,
  onClose,
  onSelectScenario,
  onNavigate,
}: DemoWalkthroughModalProps) {
  const [idx, setIdx] = useState(0);
  if (!open) return null;

  const current = STEPS[idx];

  const handleGo = async () => {
    if (current.city) {
      await onSelectScenario(current.city);
    }
    onNavigate(current.tab);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#DCE8E2] max-w-lg w-full p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#10382C] bg-[#E9F7F1] px-3 py-1 rounded-full">
            Hackathon Demo Guide · Step {current.step} of {STEPS.length}
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-bold text-[#0B2B22]">{current.title}</h3>
          <p className="text-sm text-[#24473B] leading-relaxed">{current.desc}</p>
        </div>

        <div className="flex items-center gap-1.5">
          {STEPS.map((s, i) => (
            <button
              key={s.step}
              onClick={() => setIdx(i)}
              className={`h-2 flex-1 rounded-full transition cursor-pointer ${
                i === idx ? 'bg-[#0B2B22]' : i < idx ? 'bg-[#A8E6CF]' : 'bg-[#E2ECE7]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            onClick={handleGo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E9F7F1] text-[#0B2B22] text-xs font-bold hover:bg-[#D8F3DC] transition cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {current.actionLabel || 'Jump to This View'}
          </button>

          <div className="flex gap-2">
            {idx > 0 && (
              <button
                onClick={() => setIdx(idx - 1)}
                className="px-3 py-2 rounded-xl border border-[#DCE8E2] text-xs font-semibold text-[#0B2B22] cursor-pointer"
              >
                Back
              </button>
            )}
            {idx < STEPS.length - 1 ? (
              <button
                onClick={async () => {
                  await handleGo();
                  setIdx(idx + 1);
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0B2B22] text-white text-xs font-semibold cursor-pointer"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Finish Demo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
