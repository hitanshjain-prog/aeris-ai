import { Award, BarChart3, Info, Lock, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CommunityState, ImpactSummary } from '../types/aeris';

interface ImpactCommunityPageProps {
  impact: ImpactSummary;
  community: CommunityState;
  onToggleChallenge: (id: string) => Promise<void>;
}

export function ImpactCommunityPage({
  impact,
  community,
  onToggleChallenge,
}: ImpactCommunityPageProps) {
  const chartData = [
    { name: 'CO2e Avoided (kg)', value: impact.totals.co2AvoidedKg },
    { name: 'Energy Saved (kWh)', value: impact.totals.energySavedKwh },
    { name: 'Eco Trips', value: impact.totals.sustainableTrips },
    { name: 'Completed Actions', value: impact.totals.completedActions },
  ];

  return (
    <div className="space-y-6">
      {/* ImpactX KPI Strip */}
      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10382C] bg-[#E9F7F1] px-2.5 py-1 rounded-full mb-1">
              <BarChart3 className="w-3.5 h-3.5" />
              ImpactX — Personal & Family Sustainability Analytics
            </div>
            <h2 className="text-xl font-bold text-[#0B2B22]">Measurable Action Ledger</h2>
          </div>
          <span className="text-[11px] text-[#4A6B5D] bg-[#F8FAF9] px-3 py-1.5 rounded-xl border border-[#E2ECE7]">
            Individual estimates are kept separate from citywide AQI measurements.
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#0B2B22] text-white">
            <div className="text-xs text-[#A8E6CF]">Estimated CO2e Avoided</div>
            <div className="text-2xl font-extrabold font-mono-data mt-1">
              {impact.totals.co2AvoidedKg} kg
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7]">
            <div className="text-xs text-[#4A6B5D]">Energy Saved</div>
            <div className="text-2xl font-extrabold font-mono-data text-[#0B2B22] mt-1">
              {impact.totals.energySavedKwh} kWh
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7]">
            <div className="text-xs text-[#4A6B5D]">Sustainable Trips</div>
            <div className="text-2xl font-extrabold font-mono-data text-[#0B2B22] mt-1">
              {impact.totals.sustainableTrips}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7]">
            <div className="text-xs text-[#4A6B5D]">Completed Actions</div>
            <div className="text-2xl font-extrabold font-mono-data text-[#0B2B22] mt-1">
              {impact.totals.completedActions}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECE7" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4A6B5D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4A6B5D' }} />
                <Tooltip />
                <Bar dataKey="value" fill="#10382C" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            <div className="text-xs font-bold text-[#0B2B22]">Recent Verified Action Logs</div>
            {impact.entries.length === 0 ? (
              <p className="text-xs text-[#6A8A7B]">
                Complete a LifeSync AI activity or adopt an EcoSwitch option to record impact.
              </p>
            ) : (
              impact.entries.map((e) => (
                <div
                  key={e.id}
                  className="p-3 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7] text-xs space-y-1"
                >
                  <div className="flex justify-between font-semibold text-[#0B2B22]">
                    <span>{e.actionTitle}</span>
                    <span className="font-mono-data text-emerald-800">
                      +{e.co2AvoidedKg} kg CO2e
                    </span>
                  </div>
                  <div className="text-[11px] text-[#4A6B5D]">{e.methodologyNote}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Community Pulse */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0B2B22] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#10382C]" />
              Community Pulse — Neighbourhood Challenges
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#10382C] bg-[#E9F7F1] px-2.5 py-1 rounded-full">
              <Lock className="w-3 h-3" /> Privacy-Preserving
            </span>
          </div>

          <div className="space-y-3">
            {community.challenges.map((ch) => {
              const pct = Math.min(100, Math.round((ch.completedActions / ch.targetActions) * 100));
              return (
                <div
                  key={ch.id}
                  className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DCE8E2] space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#0B2B22]">{ch.title}</div>
                      <p className="text-xs text-[#4A6B5D]">{ch.description}</p>
                    </div>
                    <button
                      onClick={() => onToggleChallenge(ch.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${
                        ch.joined
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#0B2B22] text-white hover:bg-[#10382C]'
                      }`}
                    >
                      {ch.joined ? 'Joined' : 'Join'}
                    </button>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#DCE8E2] overflow-hidden">
                    <div
                      className="h-full bg-[#10382C] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono-data text-[#4A6B5D]">
                    <span>{ch.participantsCount} households participating</span>
                    <span>
                      {ch.completedActions}/{ch.targetActions} actions ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-start gap-2 text-[11px] text-[#4A6B5D]">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{community.privacyNotice}</span>
          </div>
        </div>

        {/* Participation Leaderboard */}
        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-4">
          <h3 className="text-base font-bold text-[#0B2B22] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#10382C]" />
            Participation Leaderboard
          </h3>
          <div className="space-y-2.5">
            {community.leaderboard.map((row) => (
              <div
                key={row.rank}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7] text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B2B22] text-white font-mono-data font-bold flex items-center justify-center text-[11px]">
                    {row.rank}
                  </span>
                  <div>
                    <div className="font-semibold text-[#0B2B22]">{row.household}</div>
                    <div className="text-[11px] text-[#6A8A7B]">{row.streakDays}-day streak</div>
                  </div>
                </div>
                <span className="font-mono-data font-bold text-[#10382C]">{row.points} pts</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#6A8A7B]">{community.attributionNote}</p>
        </div>
      </div>
    </div>
  );
}
