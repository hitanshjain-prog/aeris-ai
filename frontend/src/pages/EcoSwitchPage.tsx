import { useState } from 'react';
import { ArrowRight, Check, Info, Leaf, Zap } from 'lucide-react';
import { EcoSwitchOption } from '../types/aeris';

interface EcoSwitchPageProps {
  options: EcoSwitchOption[];
  onAdopt: (opt: EcoSwitchOption) => Promise<void>;
}

export function EcoSwitchPage({ options, onAdopt }: EcoSwitchPageProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(['eco-metro', 'eco-energy']);
  const [adoptedIds, setAdoptedIds] = useState<Record<string, boolean>>({});
  const [adoptingId, setAdoptingId] = useState<string | null>(null);

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-3)
    );
  };

  const handleAdopt = async (opt: EcoSwitchOption) => {
    setAdoptingId(opt.id);
    try {
      await onAdopt(opt);
      setAdoptedIds((prev) => ({ ...prev, [opt.id]: true }));
    } finally {
      setAdoptingId(null);
    }
  };

  const compared = options.filter((o) => selectedIds.includes(o.id));
  const totalCo2 = compared.reduce((s, o) => s + o.co2AvoidedKgPerWeek, 0);
  const totalKwh = compared.reduce((s, o) => s + o.energySavedKwhPerWeek, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10382C] bg-[#E9F7F1] px-2.5 py-1 rounded-full mb-2">
            <Leaf className="w-3.5 h-3.5" />
            EcoSwitch AI — Green Alternative Discovery
          </div>
          <h2 className="text-xl font-bold text-[#0B2B22]">
            Compare & Adopt Low-Emission Everyday Switches
          </h2>
          <p className="text-xs text-[#4A6B5D] mt-1">
            Select up to 3 alternatives to compare weekly emissions, energy savings, cost, and
            AQI suitability. All figures are transparent estimates.
          </p>
        </div>

        <div className="bg-[#0B2B22] text-white rounded-xl px-5 py-3 shrink-0">
          <div className="text-[11px] text-[#A8E6CF]">Selected Bundle Potential</div>
          <div className="text-lg font-bold font-mono-data">
            {totalCo2.toFixed(1)} kg CO2e · {totalKwh.toFixed(1)} kWh / wk
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {options.map((opt) => {
          const isCompared = selectedIds.includes(opt.id);
          const isAdopted = adoptedIds[opt.id];
          return (
            <div
              key={opt.id}
              className={`bg-white rounded-2xl border p-5 space-y-3 transition ${
                isCompared ? 'border-[#0B2B22] ring-1 ring-[#0B2B22]/20' : 'border-[#E2ECE7]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-[#E9F7F1] text-[#0B2B22] font-semibold uppercase">
                      {opt.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        opt.suitableNow
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {opt.suitableNow ? 'Suitable Today' : 'Paused by AQI Safety'}
                    </span>
                  </div>
                  <div className="text-xs text-[#6A8A7B] line-through">{opt.currentHabit}</div>
                  <h3 className="text-sm font-bold text-[#0B2B22] flex items-center gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    {opt.alternativeAction}
                  </h3>
                </div>

                <button
                  onClick={() => toggleCompare(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer shrink-0 ${
                    isCompared
                      ? 'bg-[#0B2B22] text-white border-[#0B2B22]'
                      : 'bg-[#F8FAF9] text-[#0B2B22] border-[#DCE8E2]'
                  }`}
                >
                  {isCompared ? 'Comparing' : 'Compare'}
                </button>
              </div>

              <p className="text-xs text-[#24473B]">{opt.suitabilityReason}</p>

              {/* Metrics */}
              <div className="grid grid-cols-4 gap-2 bg-[#F8FAF9] rounded-xl p-3 border border-[#E2ECE7] text-center">
                <div>
                  <div className="text-[10px] text-[#6A8A7B]">CO2e Saved</div>
                  <div className="text-xs font-bold font-mono-data text-[#0B2B22]">
                    {opt.co2AvoidedKgPerWeek} kg/wk
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6A8A7B]">Energy</div>
                  <div className="text-xs font-bold font-mono-data text-[#0B2B22]">
                    {opt.energySavedKwhPerWeek} kWh
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6A8A7B]">Est. Cost</div>
                  <div className="text-xs font-bold font-mono-data text-emerald-800">
                    ₹{Math.abs(opt.estimatedWeeklyCostDeltaInr)} saved
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6A8A7B]">Convenience</div>
                  <div className="text-xs font-bold font-mono-data text-[#0B2B22]">
                    {opt.convenienceScore}/10
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[#4A6B5D] space-y-1">
                <div className="flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#10382C]" />
                  <span>
                    <strong>Assumptions:</strong> {opt.assumptions} ({opt.emissionFactorSource})
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={() => handleAdopt(opt)}
                  disabled={adoptingId === opt.id || isAdopted || !opt.suitableNow}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                    isAdopted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0B2B22] text-white hover:bg-[#10382C]'
                  }`}
                >
                  {isAdopted ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Logged to ImpactX
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" /> Adopt & Log to ImpactX
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
