import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Baby,
  Bed,
  BookOpen,
  ChefHat,
  Info,
  Shield,
  Sofa,
  Wind,
} from 'lucide-react';
import { RoomAssessmentInput, RoomRecommendation } from '../types/aeris';
import { api } from '../utils/api';

const ROOMS: Array<{
  id: RoomAssessmentInput['roomType'];
  label: string;
  icon: typeof Bed;
}> = [
  { id: 'bedroom', label: 'Bedroom', icon: Bed },
  { id: 'living_room', label: 'Living Room', icon: Sofa },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
  { id: 'study_room', label: 'Study Room', icon: BookOpen },
  { id: 'childrens_room', label: "Children's Room", icon: Baby },
];

export function AirShieldHome() {
  const [input, setInput] = useState<RoomAssessmentInput>({
    roomType: 'bedroom',
    hasWindow: true,
    windowFacesTraffic: true,
    hasExhaustFan: false,
    hasHepaPurifier: true,
    cookingFuel: 'lpg',
    recentDustOrDampness: false,
    occupantsCount: 2,
  });
  const [assessment, setAssessment] = useState<RoomRecommendation | null>(null);
  const [loading, setLoading] = useState(false);

  const runAssess = async (nextInput: RoomAssessmentInput) => {
    setLoading(true);
    try {
      const res = await api.assessRoom(nextInput);
      setAssessment(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAssess(input);
  }, []);

  const updateField = <K extends keyof RoomAssessmentInput>(
    key: K,
    val: RoomAssessmentInput[K]
  ) => {
    const next = { ...input, [key]: val };
    setInput(next);
    runAssess(next);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10382C] bg-[#E9F7F1] px-2.5 py-1 rounded-full mb-2">
          <Shield className="w-3.5 h-3.5" />
          AirShield Home — Indoor Air Intelligence
        </div>
        <h2 className="text-xl font-bold text-[#0B2B22]">
          Room-Wise Ventilation & Source Control Advisor
        </h2>
        <p className="text-xs text-[#4A6B5D] mt-1">
          Select a room and describe its conditions to get tailored ventilation timing, filtration,
          and low-cost exposure reduction guidance.
        </p>

        {/* Room Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-5">
          {ROOMS.map((room) => {
            const Icon = room.icon;
            const active = input.roomType === room.id;
            return (
              <button
                key={room.id}
                onClick={() => updateField('roomType', room.id)}
                className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#0B2B22] text-white border-[#0B2B22]'
                    : 'bg-[#F8FAF9] text-[#0B2B22] border-[#DCE8E2] hover:bg-[#E9F7F1]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{room.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Room Conditions Form */}
        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#0B2B22]">Room Conditions</h3>

          {[
            { key: 'hasWindow' as const, label: 'Has exterior window' },
            { key: 'windowFacesTraffic' as const, label: 'Window faces main road / traffic' },
            { key: 'hasExhaustFan' as const, label: 'Has working exhaust fan' },
            { key: 'hasHepaPurifier' as const, label: 'Has HEPA air purifier' },
            { key: 'recentDustOrDampness' as const, label: 'Visible dust, mold, or dampness' },
          ].map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7] text-xs font-medium text-[#0B2B22] cursor-pointer"
            >
              <span>{toggle.label}</span>
              <input
                type="checkbox"
                checked={Boolean(input[toggle.key])}
                onChange={(e) => updateField(toggle.key, e.target.checked)}
                className="w-4 h-4 accent-[#0B2B22]"
              />
            </label>
          ))}

          {input.roomType === 'kitchen' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4A6B5D]">Cooking Fuel</label>
              <select
                value={input.cookingFuel || 'lpg'}
                onChange={(e) =>
                  updateField('cookingFuel', e.target.value as RoomAssessmentInput['cookingFuel'])
                }
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 text-xs bg-[#F8FAF9]"
              >
                <option value="lpg">LPG Gas Stove</option>
                <option value="induction">Electric / Induction</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#4A6B5D]">
              Occupants in Room ({input.occupantsCount})
            </label>
            <input
              type="range"
              min={1}
              max={8}
              value={input.occupantsCount}
              onChange={(e) => updateField('occupantsCount', Number(e.target.value))}
              className="w-full accent-[#0B2B22]"
            />
          </div>
        </div>

        {/* Assessment Output */}
        <div className="lg:col-span-2 space-y-4">
          {loading && !assessment ? (
            <div className="bg-white rounded-2xl border border-[#E2ECE7] p-8 text-center text-sm text-[#4A6B5D]">
              Evaluating room conditions...
            </div>
          ) : (
            assessment && (
              <>
                {/* Smart Ventilation Advisor */}
                <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#0B2B22] flex items-center gap-2">
                      <Wind className="w-4 h-4 text-[#10382C]" />
                      Smart Ventilation Advisor
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                        assessment.estimatedRiskLevel === 'high'
                          ? 'bg-red-100 text-red-900'
                          : assessment.estimatedRiskLevel === 'elevated'
                            ? 'bg-orange-100 text-orange-900'
                            : assessment.estimatedRiskLevel === 'moderate'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      Estimated Risk: {assessment.estimatedRiskLevel}
                    </span>
                  </div>

                  <div
                    className={`p-4 rounded-xl border ${
                      assessment.ventilationAdvice.shouldOpenWindows
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="text-sm font-bold">
                      {assessment.ventilationAdvice.shouldOpenWindows
                        ? 'Windows: Brief Cross-Ventilation Recommended'
                        : 'Windows: Keep Exterior Windows Closed'}
                    </div>
                    <div className="text-xs mt-1">
                      <strong>Best Window:</strong> {assessment.ventilationAdvice.bestWindowTime}
                    </div>
                    <div className="text-xs mt-1 opacity-90">
                      {assessment.ventilationAdvice.reasoning}
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[11px] text-[#4A6B5D] bg-[#F8FAF9] p-3 rounded-xl border border-[#E2ECE7]">
                    <Info className="w-4 h-4 shrink-0 text-[#10382C]" />
                    <span>{assessment.estimationDisclaimer}</span>
                  </div>
                </div>

                {/* Actionable Indoor Hacks */}
                <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#0B2B22]">
                    Tailored Indoor Actions
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {assessment.actions.map((act, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DCE8E2] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0B2B22]">{act.title}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E9F7F1] text-[#10382C] font-semibold uppercase">
                            {act.costTier.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-[#24473B] leading-relaxed">{act.detail}</p>
                        <p className="text-[11px] text-[#10382C] font-medium">
                          Impact: {act.impact}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Safety Warnings */}
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-900">
                    <AlertOctagon className="w-4 h-4" />
                    Indoor Purification Safety Guardrails
                  </div>
                  <ul className="text-xs text-rose-900/90 space-y-1 list-disc list-inside">
                    {assessment.safetyWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
