import { useState } from 'react';
import { Bell, Check, Lock, Save, Sliders, Users } from 'lucide-react';
import { AlertItem, UserProfile } from '../types/aeris';

interface ProfileAlertsPageProps {
  profile: UserProfile;
  alerts: AlertItem[];
  onSaveProfile: (updated: Partial<UserProfile>) => Promise<void>;
  onMarkAlertRead: (id: string) => Promise<void>;
}

export function ProfileAlertsPage({
  profile,
  alerts,
  onSaveProfile,
  onMarkAlertRead,
}: ProfileAlertsPageProps) {
  const [form, setForm] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile(form);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const toggleAdaptive = (key: keyof UserProfile['adaptivePreferences']) => {
    if (typeof form.adaptivePreferences[key] !== 'boolean') return;
    setForm({
      ...form,
      adaptivePreferences: {
        ...form.adaptivePreferences,
        [key]: !form.adaptivePreferences[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Household Personalisation Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-white rounded-2xl border border-[#E2ECE7] p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#0B2B22]">
                Household Environmental Profile
              </h2>
              <p className="text-xs text-[#4A6B5D]">
                Every recommendation in LifeSync AI, AirShield Home, and EcoSwitch adapts to these settings.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2B22] text-white text-xs font-semibold hover:bg-[#10382C] transition cursor-pointer"
            >
              {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {savedNotice ? 'Saved!' : 'Save Profile'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Household Name</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">City & Neighbourhood</span>
              <input
                type="text"
                value={`${form.city} — ${form.neighbourhood}`}
                onChange={(e) => {
                  const [city, ...rest] = e.target.value.split('—');
                  setForm({
                    ...form,
                    city: city.trim(),
                    neighbourhood: rest.join('—').trim() || form.neighbourhood,
                  });
                }}
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Commute Distance (km one-way)</span>
              <input
                type="number"
                min={0}
                max={120}
                value={form.commuteDistanceKm}
                onChange={(e) => setForm({ ...form, commuteDistanceKm: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Primary Transport</span>
              <select
                value={form.transportMethod}
                onChange={(e) =>
                  setForm({
                    ...form,
                    transportMethod: e.target.value as UserProfile['transportMethod'],
                  })
                }
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              >
                <option value="car">Private Car</option>
                <option value="two_wheeler">Two-Wheeler</option>
                <option value="metro_bus">Metro / Bus</option>
                <option value="walk_cycle">Walk / Cycle</option>
                <option value="wfh">Work from Home</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Work / Study Mode</span>
              <select
                value={form.workMode}
                onChange={(e) =>
                  setForm({ ...form, workMode: e.target.value as UserProfile['workMode'] })
                }
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              >
                <option value="hybrid">Hybrid</option>
                <option value="office">Office</option>
                <option value="wfh">Work from Home</option>
                <option value="college">College / Student</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Traffic Proximity</span>
              <select
                value={form.trafficProximity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    trafficProximity: e.target.value as UserProfile['trafficProximity'],
                  })
                }
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              >
                <option value="high_traffic_road">Near High-Traffic Road</option>
                <option value="mixed_urban">Mixed Urban Neighbourhood</option>
                <option value="green_residential">Green Residential Area</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Home Ventilation</span>
              <select
                value={form.ventilationCondition}
                onChange={(e) =>
                  setForm({
                    ...form,
                    ventilationCondition: e.target.value as UserProfile['ventilationCondition'],
                  })
                }
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              >
                <option value="cross_ventilation">Good Cross-Ventilation</option>
                <option value="single_side">Single-Side Windows</option>
                <option value="sealed_ac">Sealed / AC Dominant</option>
                <option value="limited">Limited Ventilation</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#4A6B5D]">Indoor Filtration</span>
              <select
                value={form.indoorFiltration}
                onChange={(e) =>
                  setForm({
                    ...form,
                    indoorFiltration: e.target.value as UserProfile['indoorFiltration'],
                  })
                }
                className="w-full rounded-xl border border-[#DCE8E2] px-3 py-2 bg-[#F8FAF9]"
              >
                <option value="hepa_purifier">HEPA Air Purifier</option>
                <option value="ac_filter">AC Standard Filter Only</option>
                <option value="exhaust_only">Kitchen/Bath Exhaust Only</option>
                <option value="none">No Mechanical Filtration</option>
              </select>
            </label>
          </div>

          {/* Family Members */}
          <div className="pt-3 border-t border-[#E2ECE7] space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B2B22]">
              <Users className="w-4 h-4 text-[#10382C]" />
              Family Member Profiles & Privacy Controls
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {form.familyMembers.map((fm, idx) => (
                <div
                  key={fm.id}
                  className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#DCE8E2] text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0B2B22]">
                      {fm.name} ({fm.role})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...form.familyMembers];
                        next[idx] = { ...fm, privacyPrivateProfile: !fm.privacyPrivateProfile };
                        setForm({ ...form, familyMembers: next });
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${
                        fm.privacyPrivateProfile
                          ? 'bg-[#0B2B22] text-[#A8E6CF]'
                          : 'bg-white border border-[#DCE8E2] text-[#4A6B5D]'
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" />
                      {fm.privacyPrivateProfile ? 'Private' : 'Household Shared'}
                    </button>
                  </div>
                  <div className="text-[#4A6B5D]">{fm.dailySchedule}</div>
                  <div className="text-[11px] font-mono-data text-[#10382C]">
                    Commute: {fm.commuteMode.replace('_', ' ')} · Sensitivity: {fm.outdoorSensitivity}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Adaptive AI Preferences Inspector */}
          <div className="pt-3 border-t border-[#E2ECE7] space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B2B22]">
              <Sliders className="w-4 h-4 text-[#10382C]" />
              Adaptive AI Learned Preferences (Inspect & Edit)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                { key: 'avoidOutdoorCyclingWhenPoor' as const, label: 'Avoid outdoor cycling when AQI is poor' },
                { key: 'preferPublicTransit' as const, label: 'Prefer Metro / public transit options' },
                { key: 'preferLowCostIndoorFixes' as const, label: 'Prioritize low-cost indoor improvements' },
                { key: 'limitedVentilation' as const, label: 'Account for limited home ventilation' },
              ].map((pref) => (
                <label
                  key={pref.key}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7] cursor-pointer"
                >
                  <span>{pref.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(form.adaptivePreferences[pref.key])}
                    onChange={() => toggleAdaptive(pref.key)}
                    className="w-4 h-4 accent-[#0B2B22]"
                  />
                </label>
              ))}
            </div>
          </div>
        </form>

        {/* Alert Centre */}
        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0B2B22] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#10382C]" />
              Intelligent Alert Centre
            </h3>
            <span className="text-xs font-mono-data text-[#4A6B5D]">
              {alerts.filter((a) => !a.read).length} unread
            </span>
          </div>

          <div className="space-y-3">
            {alerts.map((al) => (
              <div
                key={al.id}
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  al.severity === 'critical'
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-[#F8FAF9] border-[#DCE8E2]'
                } ${al.read ? 'opacity-70' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0B2B22]">{al.title}</span>
                  {!al.read && (
                    <button
                      onClick={() => onMarkAlertRead(al.id)}
                      className="text-[11px] font-semibold text-[#10382C] hover:underline cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
                <p className="text-[#24473B] leading-relaxed">{al.message}</p>
                <div className="text-[10px] font-mono-data text-[#6A8A7B]">
                  {al.source} · {new Date(al.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
