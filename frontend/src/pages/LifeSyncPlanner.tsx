import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { PlannerItem, SafetyEvaluation, TimeBlock } from '../types/aeris';

interface LifeSyncPlannerProps {
  items: PlannerItem[];
  safety: SafetyEvaluation;
  onUpdateStatus: (id: string, status: 'pending' | 'completed' | 'skipped') => Promise<void>;
  onRegenerate: () => Promise<void>;
  onAddCustom: (payload: {
    timeBlock: TimeBlock;
    timeSlot: string;
    title: string;
    detail: string;
  }) => Promise<void>;
}

const BLOCKS: Array<{ key: TimeBlock; label: string; subtitle: string }> = [
  { key: 'morning', label: 'Morning', subtitle: 'Outdoor guidance, commute & household prep' },
  { key: 'afternoon', label: 'Afternoon', subtitle: 'Workplace/study air & ventilation window' },
  { key: 'evening', label: 'Evening', subtitle: 'Exercise alternatives, cleaning & energy' },
  { key: 'night', label: 'Night', subtitle: 'Bedroom air prep & next-day briefing' },
];

export function LifeSyncPlanner({
  items,
  safety,
  onUpdateStatus,
  onRegenerate,
  onAddCustom,
}: LifeSyncPlannerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customBlock, setCustomBlock] = useState<TimeBlock>('evening');
  const [customSlot, setCustomSlot] = useState('19:00');
  const [customTitle, setCustomTitle] = useState('');
  const [customDetail, setCustomDetail] = useState('');

  const completedCount = items.filter((i) => i.status === 'completed').length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const handleRegen = async () => {
    setRegenerating(true);
    try {
      await onRegenerate();
    } finally {
      setRegenerating(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    await onAddCustom({
      timeBlock: customBlock,
      timeSlot: customSlot,
      title: customTitle.trim(),
      detail: customDetail.trim(),
    });
    setCustomTitle('');
    setCustomDetail('');
    setShowCustomForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Progress */}
      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10382C] bg-[#E9F7F1] px-2.5 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            LifeSync AI — Daily Autopilot
          </div>
          <h2 className="text-xl font-bold text-[#0B2B22]">
            Personalised Morning-to-Night Routine
          </h2>
          <p className="text-xs text-[#4A6B5D] max-w-xl">
            Every action adapts to live/demo AQI, your commute, household ventilation, and your past
            completed/skipped choices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#F8FAF9] border border-[#E2ECE7] rounded-xl px-4 py-2 text-right">
            <div className="text-[11px] text-[#4A6B5D] font-medium">Daily Progress</div>
            <div className="text-lg font-bold font-mono-data text-[#0B2B22]">
              {completedCount}/{items.length} ({progressPct}%)
            </div>
          </div>
          <button
            onClick={() => setShowCustomForm(!showCustomForm)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#CBE5D8] bg-white text-xs font-semibold text-[#0B2B22] hover:bg-[#F3F8F5] transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Activity
          </button>
          <button
            onClick={handleRegen}
            disabled={regenerating}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0B2B22] text-white text-xs font-semibold hover:bg-[#10382C] transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
            Regenerate Plan
          </button>
        </div>
      </div>

      {/* Safety Rules Active Strip */}
      <div className="px-4 py-2.5 rounded-xl bg-[#0B2B22] text-[#A8E6CF] text-xs flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>
          <strong>Active Safety Guardrails:</strong> {safety.appliedRules.join(' · ')}
        </span>
      </div>

      {/* Add Custom Activity Form */}
      {showCustomForm && (
        <form
          onSubmit={handleCustomSubmit}
          className="bg-white rounded-2xl border border-[#CBE5D8] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-[#0B2B22]">Add Custom Household Activity</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={customBlock}
              onChange={(e) => setCustomBlock(e.target.value as TimeBlock)}
              className="rounded-xl border border-[#DCE8E2] px-3 py-2 text-sm bg-[#F8FAF9]"
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
            <input
              type="text"
              value={customSlot}
              onChange={(e) => setCustomSlot(e.target.value)}
              placeholder="Time slot (e.g. 19:00)"
              className="rounded-xl border border-[#DCE8E2] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Activity title (e.g. Wipe window sills)"
              required
              className="rounded-xl border border-[#DCE8E2] px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            value={customDetail}
            onChange={(e) => setCustomDetail(e.target.value)}
            placeholder="Optional notes or environmental goal"
            className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-[#4A6B5D] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[#0B2B22] text-white text-xs font-semibold cursor-pointer"
            >
              Save Activity
            </button>
          </div>
        </form>
      )}

      {/* Time Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {BLOCKS.map((block) => {
          const blockItems = items.filter((i) => i.timeBlock === block.key);
          return (
            <div
              key={block.key}
              className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-3"
            >
              <div className="border-b border-[#E2ECE7] pb-3">
                <h3 className="text-base font-bold text-[#0B2B22]">{block.label}</h3>
                <p className="text-xs text-[#4A6B5D]">{block.subtitle}</p>
              </div>

              {blockItems.length === 0 ? (
                <p className="text-xs text-[#6A8A7B] py-4">No activities scheduled in this block.</p>
              ) : (
                <div className="space-y-3">
                  {blockItems.map((item) => {
                    const isExpanded = expandedId === item.id;
                    const rec = item.recommendation;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 transition ${
                          item.status === 'completed'
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : item.status === 'skipped'
                              ? 'bg-slate-50 border-slate-200 opacity-75'
                              : 'bg-[#F8FAF9] border-[#DCE8E2]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-data">
                              <span className="inline-flex items-center gap-1 text-[#10382C] font-semibold">
                                <Clock className="w-3 h-3" />
                                {item.timeSlot}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#E9F7F1] text-[#0B2B22] uppercase font-sans font-semibold">
                                {rec.category}
                              </span>
                              {rec.safetyRuleApplied && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-sans font-semibold">
                                  Safety Rule
                                </span>
                              )}
                            </div>
                            <h4
                              className={`text-sm font-bold text-[#0B2B22] ${
                                item.status === 'completed' ? 'line-through decoration-emerald-600' : ''
                              }`}
                            >
                              {item.title}
                            </h4>
                            <p className="text-xs text-[#24473B] leading-relaxed">
                              {rec.recommendedAction}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() =>
                                onUpdateStatus(
                                  item.id,
                                  item.status === 'completed' ? 'pending' : 'completed'
                                )
                              }
                              title="Mark Completed"
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                item.status === 'completed'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-[#10382C] border-[#DCE8E2] hover:bg-emerald-50'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() =>
                                onUpdateStatus(
                                  item.id,
                                  item.status === 'skipped' ? 'pending' : 'skipped'
                                )
                              }
                              title="Skip (adapts future plans)"
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                item.status === 'skipped'
                                  ? 'bg-slate-600 text-white border-slate-600'
                                  : 'bg-white text-slate-600 border-[#DCE8E2] hover:bg-slate-100'
                              }`}
                            >
                              <SkipForward className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <button
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#10382C] hover:underline cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              Hide AI Reasoning <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              View Reasoning, Impact & Alternatives <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-[#DCE8E2] space-y-2 text-xs text-[#24473B]">
                            <div>
                              <strong>Why:</strong> {rec.reason}
                            </div>
                            <div>
                              <strong>Environmental Data:</strong>{' '}
                              <span className="font-mono-data">{rec.environmentalContext}</span>
                            </div>
                            <div>
                              <strong>Practical Benefit:</strong> {rec.expectedPracticalBenefit}
                            </div>
                            <div>
                              <strong>Estimated Impact:</strong> {rec.estimatedImpact}
                            </div>
                            <div>
                              <strong>Confidence & Limitations:</strong> {rec.confidenceAndLimitations}
                            </div>
                            <div>
                              <strong>Alternatives:</strong> {rec.alternatives.join(' · ')}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
