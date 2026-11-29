import {
  Activity,
  AlertTriangle,
  Compass,
  Droplets,
  Info,
  MapPin,
  ShieldAlert,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PollutionMap } from '../components/PollutionMap';
import { EnvironmentalSnapshot, SafetyEvaluation, UserProfile } from '../types/aeris';
import { getAqiBadgeClasses } from '../utils/api';

interface OverviewDashboardProps {
  env: EnvironmentalSnapshot;
  safety: SafetyEvaluation;
  profile: UserProfile;
  onNavigate: (tab: string) => void;
}

export function OverviewDashboard({ env, safety, profile, onNavigate }: OverviewDashboardProps) {
  const r = env.readings;

  const originLabel =
    env.dataOrigin === 'simulated_demo'
      ? 'SIMULATED DEMO'
      : env.dataOrigin === 'modelled_forecast'
        ? 'MODELLED LIVE (OPEN-METEO)'
        : 'MEASURED';

  return (
    <div className="space-y-6">
      {/* Top Hero Intelligence Strip */}
      <div className="rounded-2xl bg-[#0B2B22] text-white p-6 md:p-7 shadow-sm relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#A8E6CF]/10 blur-2xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#164A3B] text-[#A8E6CF]">
                <MapPin className="w-3.5 h-3.5" />
                {env.location.city} · {env.location.neighbourhood}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-emerald-100 font-mono-data">
                {originLabel}
              </span>
              <span className="text-emerald-200/80">
                Updated {new Date(env.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              {env.interpretation.headline}
            </h2>
            <p className="text-emerald-100/90 text-sm md:text-base leading-relaxed">
              {env.interpretation.whatItMeans}
            </p>
          </div>

          <div className="flex items-center gap-5 bg-[#10382C] border border-[#1E5947] rounded-2xl p-5 shrink-0">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#A8E6CF] font-semibold">
                CPCB AQI
              </div>
              <div className="text-4xl md:text-5xl font-extrabold font-mono-data mt-1">
                {r.aqi}
              </div>
              <span
                className={`inline-block mt-2 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getAqiBadgeClasses(r.aqi)}`}
              >
                {r.category}
              </span>
            </div>
            <div className="h-16 w-px bg-[#1E5947]" />
            <div className="space-y-1.5 text-xs text-emerald-100/90 font-mono-data">
              <div>PM2.5: <strong className="text-white">{r.pm25}</strong> µg/m³</div>
              <div>PM10: <strong className="text-white">{r.pm10}</strong> µg/m³</div>
              <div>NO2: <strong className="text-white">{r.no2}</strong> µg/m³</div>
              <div>O3: <strong className="text-white">{r.ozone}</strong> µg/m³</div>
            </div>
          </div>
        </div>

        {/* Deterministic Safety Rule Banner */}
        <div className="mt-5 pt-4 border-t border-[#1E5947] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs md:text-sm text-emerald-100">
            <ShieldAlert className="w-4 h-4 text-[#A8E6CF] shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Safety Decision Engine:</strong> {safety.officialAdvisory}
            </span>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => onNavigate('planner')}
              className="px-3.5 py-1.5 rounded-lg bg-[#A8E6CF] text-[#0B2B22] text-xs font-semibold hover:bg-[#93DFC1] transition cursor-pointer"
            >
              Open LifeSync Plan
            </button>
            <button
              onClick={() => onNavigate('copilot')}
              className="px-3.5 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition cursor-pointer"
            >
              Ask AERIS Copilot
            </button>
          </div>
        </div>
      </div>

      {/* Data Transparency Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#E9F7F1] border border-[#CBE5D8] text-xs text-[#10382C]">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-[#0B2B22]" />
          <span>
            <strong>Source:</strong> {env.dataSource} · <strong>Confidence:</strong>{' '}
            {env.confidence.replace('_', ' ')} — {env.availabilityNote}
          </span>
        </div>
        <span className="font-mono-data shrink-0 text-[#1E5947]">
          Profile: {profile.householdSize} members · {profile.workMode.toUpperCase()}
        </span>
      </div>

      {/* Pollutant + Weather Telemetry Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'PM2.5', val: `${r.pm25}`, unit: 'µg/m³', icon: Activity },
          { label: 'PM10', val: `${r.pm10}`, unit: 'µg/m³', icon: Activity },
          { label: 'NO2', val: `${r.no2}`, unit: 'µg/m³', icon: AlertTriangle },
          { label: 'SO2', val: `${r.so2}`, unit: 'µg/m³', icon: AlertTriangle },
          { label: 'CO', val: `${r.co}`, unit: 'µg/m³', icon: Activity },
          { label: 'Temp', val: `${r.temperatureC}°`, unit: 'Celsius', icon: Thermometer },
          { label: 'Humidity', val: `${r.humidityPct}%`, unit: 'RH', icon: Droplets },
          { label: 'Wind', val: `${r.windSpeedKmh}`, unit: 'km/h', icon: Wind },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white rounded-xl border border-[#E2ECE7] p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-xs text-[#4A6B5D] font-medium">
                <span>{item.label}</span>
                <Icon className="w-3.5 h-3.5 text-[#1E5947]" />
              </div>
              <div className="mt-2">
                <div className="text-lg font-bold font-mono-data text-[#0B2B22]">{item.val}</div>
                <div className="text-[11px] text-[#6A8A7B]">{item.unit}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main 2-Column Intelligence: SmogSense Timeline + Pollution Interpretation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SmogSense AI Timeline */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0B2B22] flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#10382C]" />
                SmogSense AI — 24h Pollution Trajectory
              </h3>
              <p className="text-xs text-[#4A6B5D]">
                Hourly AQI & PM2.5 outlook ({env.dataOrigin === 'simulated_demo' ? 'Simulated Demo Curve' : 'Open-Meteo Modelled Forecast'})
              </p>
            </div>
            <span className="text-xs font-mono-data px-2.5 py-1 rounded-lg bg-[#F3F8F5] text-[#10382C]">
              Peak Window: {env.hourlyForecast.reduce((max, p) => (p.aqi > max.aqi ? p : max), env.hourlyForecast[0])?.hourLabel}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={env.hourlyForecast} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10382C" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A8E6CF" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECE7" />
                <XAxis dataKey="hourLabel" tick={{ fontSize: 11, fill: '#4A6B5D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4A6B5D' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B2B22',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="CPCB AQI"
                  stroke="#0B2B22"
                  strokeWidth={2.5}
                  fill="url(#aqiGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="pm25"
                  name="PM2.5 (µg/m³)"
                  stroke="#D97706"
                  strokeWidth={1.8}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pollution Interpretation Engine */}
        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-4">
          <h3 className="text-base font-bold text-[#0B2B22]">Why Conditions Are Changing</h3>

          <div className="space-y-2">
            {env.interpretation.elevatedPollutants.map((p) => (
              <div
                key={p.name}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAF9] border border-[#E2ECE7] text-xs"
              >
                <div>
                  <span className="font-semibold text-[#0B2B22]">{p.name}</span>
                  <span className="text-[#6A8A7B] ml-2">WHO: {p.whoGuideline}</span>
                </div>
                <span
                  className={`font-mono-data font-semibold px-2 py-0.5 rounded-md ${
                    p.status === 'elevated'
                      ? 'bg-red-100 text-red-800'
                      : p.status === 'moderate'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {p.value}
                </span>
              </div>
            ))}
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A6B5D] mb-1.5">
              Contributing Factors
            </div>
            <ul className="space-y-1.5 text-xs text-[#24473B]">
              {env.interpretation.contributingFactors.map((f, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10382C] mt-1.5 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A6B5D] mb-1.5">
              Immediate Household Shifts
            </div>
            <ul className="space-y-1.5 text-xs text-[#0B2B22] font-medium">
              {env.interpretation.immediateChanges.map((c, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-emerald-700 font-bold">→</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Interactive Pollution Map */}
      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0B2B22]">
              Location-Aware Air Quality Map
            </h3>
            <p className="text-xs text-[#4A6B5D]">
              Click any station ring to inspect local AQI, PM2.5, and data origin.
            </p>
          </div>
          <span className="text-xs text-[#4A6B5D] font-mono-data">
            Lat {env.location.latitude.toFixed(3)}, Lon {env.location.longitude.toFixed(3)}
          </span>
        </div>
        <PollutionMap center={env.location} stations={env.nearbyStations} />
      </div>
    </div>
  );
}
