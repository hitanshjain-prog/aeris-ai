import {
  AlertItem,
  CommunityState,
  CopilotMessage,
  DemoCityId,
  EcoSwitchOption,
  EnvironmentalSnapshot,
  ImpactSummary,
  PlannerItem,
  RoomAssessmentInput,
  RoomRecommendation,
  SafetyEvaluation,
  TimeBlock,
  UserProfile,
} from '../types/aeris';

// --- Client-side Standalone Fallback (for static hosting like Vercel without a separate backend) ---
const DEMO_META: Record<
  DemoCityId,
  { city: string; neighbourhood: string; lat: number; lon: number; aqi: number; pm25: number; pm10: number; no2: number; temp: number; hum: number; wind: number; title: string; summary: string; curve: number[] }
> = {
  delhi: {
    city: 'Delhi',
    neighbourhood: 'Rohini Sector 13',
    lat: 28.7041,
    lon: 77.1025,
    aqi: 388,
    pm25: 238,
    pm10: 362,
    no2: 94,
    temp: 11.4,
    hum: 84,
    wind: 3.2,
    title: 'Severe Winter Smog & Thermal Inversion',
    summary: 'Calm winds (3.2 km/h) and low morning temperatures trap vehicular exhaust, biomass smoke, and regional particulate haze close to ground level.',
    curve: [395, 408, 412, 388, 355, 318, 290, 275, 282, 310, 348, 378],
  },
  pune: {
    city: 'Pune',
    neighbourhood: 'Kothrud',
    lat: 18.5074,
    lon: 73.8077,
    aqi: 142,
    pm25: 68,
    pm10: 138,
    no2: 52,
    temp: 23.5,
    hum: 54,
    wind: 9.8,
    title: 'Urban Construction & Morning Commute Haze',
    summary: 'Moderate particulate buildup from arterial traffic and construction dust; afternoon valley breeze is expected to improve dispersion.',
    curve: [135, 148, 156, 142, 126, 108, 96, 102, 118, 128, 134, 138],
  },
  mumbai: {
    city: 'Mumbai',
    neighbourhood: 'Bandra Kurla Complex',
    lat: 19.0653,
    lon: 72.8682,
    aqi: 178,
    pm25: 84,
    pm10: 152,
    no2: 78,
    temp: 27.8,
    hum: 76,
    wind: 12.4,
    title: 'High-Density Urban Traffic & Coastal Humidity',
    summary: 'Elevated NO2 and fine particulates along major transit corridors, partially moderated by afternoon sea breeze.',
    curve: [170, 184, 192, 178, 152, 132, 124, 138, 156, 168, 172, 174],
  },
  bengaluru: {
    city: 'Bengaluru',
    neighbourhood: 'Indiranagar',
    lat: 12.9784,
    lon: 77.6408,
    aqi: 82,
    pm25: 34,
    pm10: 76,
    no2: 39,
    temp: 24.1,
    hum: 61,
    wind: 14.2,
    title: 'Changing Urban Air Quality & Peak-Hour Corridors',
    summary: 'Generally satisfactory background air with localized rush-hour spikes near arterial junctions and good midday mixing.',
    curve: [78, 88, 96, 82, 68, 58, 54, 62, 76, 84, 80, 76],
  },
};

function catForAqi(aqi: number) {
  if (aqi <= 50) return 'Good' as const;
  if (aqi <= 100) return 'Satisfactory' as const;
  if (aqi <= 200) return 'Moderate' as const;
  if (aqi <= 300) return 'Poor' as const;
  if (aqi <= 400) return 'Very Poor' as const;
  return 'Severe' as const;
}

let localProfile: UserProfile = {
  id: 'default-family-profile',
  name: 'Sharma Household',
  city: 'Delhi',
  neighbourhood: 'Rohini Sector 13',
  latitude: 28.7041,
  longitude: 77.1025,
  locationPermissionGranted: false,
  householdSize: 4,
  commuteDistanceKm: 14,
  transportMethod: 'car',
  workTiming: '08:45 - 18:00',
  dailyOutdoorActivities: ['Morning walk', 'Evening cycling'],
  workMode: 'hybrid',
  ventilationCondition: 'single_side',
  indoorFiltration: 'hepa_purifier',
  roomConcerns: ['Bedroom', 'Kitchen', "Children's Room"],
  sustainabilityGoals: ['Lower commute emissions', 'Protect indoor air', 'Reduce energy waste'],
  lifestylePreferences: ['Budget-conscious indoor fixes', 'Public transit when practical'],
  trafficProximity: 'high_traffic_road',
  familyMembers: [
    { id: 'fm-1', name: 'Aarav', role: 'parent', ageGroup: 'adult', dailySchedule: 'Office commute 08:45 - 18:00', commuteMode: 'car', outdoorSensitivity: 'standard', privacyPrivateProfile: false },
    { id: 'fm-2', name: 'Meera', role: 'parent', ageGroup: 'adult', dailySchedule: 'Work from home 09:30 - 17:30', commuteMode: 'wfh', outdoorSensitivity: 'elevated', privacyPrivateProfile: false },
    { id: 'fm-3', name: 'Rohan', role: 'student', ageGroup: 'teen', dailySchedule: 'College 08:00 - 15:30', commuteMode: 'metro_bus', outdoorSensitivity: 'standard', privacyPrivateProfile: false },
    { id: 'fm-4', name: 'Ananya', role: 'child', ageGroup: 'child', dailySchedule: 'School 08:15 - 14:00', commuteMode: 'school_bus', outdoorSensitivity: 'elevated', privacyPrivateProfile: true },
  ],
  adaptivePreferences: {
    avoidOutdoorCyclingWhenPoor: false,
    preferPublicTransit: false,
    lateNightSchedule: false,
    limitedVentilation: false,
    preferLowCostIndoorFixes: true,
    skippedCategories: {},
    completedCategories: {},
  },
  demoScenario: 'delhi',
};

function buildLocalEnv(cityId: DemoCityId = 'delhi'): EnvironmentalSnapshot {
  const c = DEMO_META[cityId];
  const now = new Date();
  return {
    location: { city: c.city, neighbourhood: c.neighbourhood, latitude: c.lat, longitude: c.lon },
    readings: {
      aqi: c.aqi, aqiStandard: 'CPCB_IND', category: catForAqi(c.aqi),
      pm25: c.pm25, pm10: c.pm10, no2: c.no2, so2: 18, co: 1650, ozone: 44,
      temperatureC: c.temp, humidityPct: c.hum, windSpeedKmh: c.wind, windDirectionDeg: 295,
    },
    dataOrigin: 'simulated_demo',
    dataSource: `AERIS Hackathon Demo Scenario (${c.title})`,
    lastUpdated: now.toISOString(),
    confidence: 'demo_simulation',
    availabilityNote: 'Running in standalone demo mode. Connect the Node/SQLite backend for persistent storage & live API caching.',
    interpretation: {
      headline: `${c.city} (${c.neighbourhood}): ${catForAqi(c.aqi)} Air Quality — AQI ${c.aqi} (Simulated Demo)`,
      whatItMeans: c.summary,
      elevatedPollutants: [
        { name: 'PM2.5', value: `${c.pm25} µg/m³`, whoGuideline: '15 µg/m³ (24h)', status: c.pm25 > 60 ? 'elevated' : 'moderate' },
        { name: 'PM10', value: `${c.pm10} µg/m³`, whoGuideline: '45 µg/m³ (24h)', status: c.pm10 > 100 ? 'elevated' : 'moderate' },
        { name: 'NO2', value: `${c.no2} µg/m³`, whoGuideline: '25 µg/m³ (24h)', status: c.no2 > 60 ? 'elevated' : 'moderate' },
      ],
      contributingFactors: [
        `Wind speed at ${c.wind} km/h and ${c.hum}% humidity affect near-surface dispersion.`,
        'Urban road traffic emissions and resuspended dust.',
      ],
      immediateChanges: c.aqi > 200
        ? ['Move morning walks & cycling indoors.', 'Keep street-facing windows sealed.', 'Use N95 mask outdoors and Metro/Bus where available.']
        : ['Prefer midday hours for outdoor exercise.', 'Use kitchen exhaust while cooking.', 'Batch errands to reduce cold-start trips.'],
      officialAdvisoryNote: 'Calculated on India CPCB AQI scale. Follow official CPCB/WHO guidance.',
    },
    hourlyForecast: c.curve.map((aqi, i) => {
      const dt = new Date(now.getTime() + i * 2 * 3600 * 1000);
      return {
        timestamp: dt.toISOString(),
        hourLabel: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        aqi,
        pm25: Math.round(c.pm25 * (aqi / c.aqi)),
        pm10: Math.round(c.pm10 * (aqi / c.aqi)),
        no2: c.no2,
        temperatureC: c.temp,
        windSpeedKmh: c.wind,
        dataOrigin: 'simulated_demo',
      };
    }),
    nearbyStations: [
      { id: 'st-1', name: `${c.neighbourhood} Central`, neighbourhood: c.neighbourhood, latitude: c.lat, longitude: c.lon, aqi: c.aqi, pm25: c.pm25, category: catForAqi(c.aqi), dataOrigin: 'simulated_demo' },
      { id: 'st-2', name: `${c.city} Traffic Junction`, neighbourhood: c.city, latitude: c.lat + 0.02, longitude: c.lon + 0.018, aqi: Math.round(c.aqi * 1.12), pm25: Math.round(c.pm25 * 1.12), category: catForAqi(Math.round(c.aqi * 1.12)), dataOrigin: 'simulated_demo' },
      { id: 'st-3', name: `${c.city} Green Belt`, neighbourhood: c.city, latitude: c.lat - 0.018, longitude: c.lon + 0.022, aqi: Math.round(c.aqi * 0.82), pm25: Math.round(c.pm25 * 0.82), category: catForAqi(Math.round(c.aqi * 0.82)), dataOrigin: 'simulated_demo' },
    ],
  };
}

function buildLocalSafety(env: EnvironmentalSnapshot): SafetyEvaluation {
  const isPoor = env.readings.aqi > 200;
  return {
    allowOutdoorExercise: !isPoor,
    allowNaturalVentilation: env.readings.aqi <= 130,
    requireMaskAdvisory: isPoor,
    severityTier: env.readings.aqi > 300 ? 'critical' : isPoor ? 'high_risk' : env.readings.aqi > 100 ? 'caution' : 'normal',
    officialAdvisory: isPoor
      ? 'CPCB Poor/Severe Threshold: Shift outdoor exercise indoors, keep street-facing windows closed, and wear an N95 mask outdoors.'
      : 'Air quality allows light outdoor activity away from heavy traffic corridors.',
    appliedRules: isPoor
      ? ['RULE_HIGH_RISK_SHIFT_EXERCISE_INDOORS', 'RULE_LIMIT_STREET_FACING_VENTILATION']
      : ['RULE_NORMAL_CONDITIONS'],
  };
}

let localPlanner: PlannerItem[] = [
  {
    id: 'pl-1', profileId: 'default-family-profile', timeBlock: 'morning', timeSlot: '06:45 - 07:30',
    title: 'Indoor Mobility & Breathing Routine', status: 'pending', isCustom: false,
    recommendation: {
      id: 'r-1', title: 'Indoor Mobility & Breathing Routine', category: 'outdoor',
      recommendedAction: 'Skip outdoor morning walk/cycling and do a 20-minute indoor stretching session away from street-facing windows.',
      reason: 'High morning PM2.5 inversion makes elevated outdoor breathing rates unsafe.',
      environmentalContext: 'PM2.5 elevated | CPCB Safety Rule Active',
      expectedPracticalBenefit: 'Avoids peak morning smog exposure.',
      estimatedImpact: 'Cuts morning particulate exposure window by ~45 minutes.',
      confidenceAndLimitations: 'Based on CPCB threshold rules; not medical advice.',
      alternatives: ['Indoor yoga or resistance bands'],
      safetyRuleApplied: 'RULE_HIGH_RISK_SHIFT_EXERCISE_INDOORS',
      priority: 'critical',
    },
  },
  {
    id: 'pl-2', profileId: 'default-family-profile', timeBlock: 'morning', timeSlot: '08:45',
    title: 'Switch Commute to Metro / Public Transit', status: 'pending', isCustom: false,
    recommendation: {
      id: 'r-2', title: 'Switch Commute to Metro / Public Transit', category: 'commute',
      recommendedAction: 'Wear an N95 mask to the station and take Metro/Bus for your 14 km commute instead of a solo car.',
      reason: 'Reduces per-passenger tailpipe emissions and traffic stress.',
      environmentalContext: '14 km commute | High-traffic corridor',
      expectedPracticalBenefit: 'Saves fuel and avoids rush-hour driving.',
      estimatedImpact: '~3.4 kg CO2e avoided today vs solo petrol car.',
      confidenceAndLimitations: 'Assumes metro/bus route availability.',
      alternatives: ['Carpool with colleagues', 'Work from home if hybrid'],
      priority: 'high',
    },
  },
  {
    id: 'pl-3', profileId: 'default-family-profile', timeBlock: 'afternoon', timeSlot: '13:30 - 15:00',
    title: 'Keep Windows Closed & Run Kitchen Exhaust', status: 'pending', isCustom: false,
    recommendation: {
      id: 'r-3', title: 'Keep Windows Closed & Run Kitchen Exhaust', category: 'ventilation',
      recommendedAction: 'Keep exterior windows sealed during cooking and run the kitchen exhaust fan with lids covered.',
      reason: 'Prevents outdoor smog infiltration while venting indoor cooking PM2.5.',
      environmentalContext: 'Outdoor AQI elevated | Single-side ventilation',
      expectedPracticalBenefit: 'Reduces indoor cooking smoke spread.',
      estimatedImpact: 'Lowers estimated indoor particulate buildup.',
      confidenceAndLimitations: 'Estimated without an indoor air sensor.',
      alternatives: ['Damp microfiber surface wipe'],
      priority: 'high',
    },
  },
  {
    id: 'pl-4', profileId: 'default-family-profile', timeBlock: 'evening', timeSlot: '18:00 - 19:30',
    title: 'Evening Smog Lock-In & Wet Dusting', status: 'pending', isCustom: false,
    recommendation: {
      id: 'r-4', title: 'Evening Smog Lock-In & Wet Dusting', category: 'energy',
      recommendedAction: 'Batch errands into one trip before 17:30 and damp-mop floors instead of dry sweeping.',
      reason: 'Dry sweeping resuspends settled dust indoors.',
      environmentalContext: 'Evening inversion window',
      expectedPracticalBenefit: 'Cleaner indoor surfaces and lower trip fuel use.',
      estimatedImpact: '~1.2 kWh & ~0.9 kg CO2e saved.',
      confidenceAndLimitations: 'Uses CEA India grid factor (0.71 kg CO2e/kWh).',
      alternatives: ['Consolidated weekly delivery'],
      priority: 'medium',
    },
  },
  {
    id: 'pl-5', profileId: 'default-family-profile', timeBlock: 'night', timeSlot: '21:30 - 22:30',
    title: 'Bedroom Air Prep & Next-Day Briefing', status: 'pending', isCustom: false,
    recommendation: {
      id: 'r-5', title: 'Bedroom Air Prep & Next-Day Briefing', category: 'family',
      recommendedAction: 'Run HEPA purifier 45 minutes before sleep on low mode, avoid incense/candles, and prep N95 masks for tomorrow.',
      reason: 'Indoor combustion spikes overnight PM2.5 in closed bedrooms.',
      environmentalContext: 'HEPA purifier available | 4-person household',
      expectedPracticalBenefit: 'Protects overnight air quality for children & family.',
      estimatedImpact: 'Eliminates avoidable overnight combustion particulates.',
      confidenceAndLimitations: 'Requires dedicated sensor for exact indoor PM2.5.',
      alternatives: ['Seal bedroom door gap with a rolled towel'],
      priority: 'high',
    },
  },
];

let localImpact: ImpactSummary = {
  totals: { co2AvoidedKg: 4.3, energySavedKwh: 1.5, sustainableTrips: 1, reusableSwaps: 2, completedActions: 2 },
  entries: [
    { id: 'imp-seed-1', actionTitle: 'Metro Commute Switch', category: 'commute', co2AvoidedKg: 3.4, energySavedKwh: 0.3, methodologyNote: 'DEFRA/India GHG passenger vehicle vs metro factor.', createdAt: new Date().toISOString() },
    { id: 'imp-seed-2', actionTitle: 'Eco Thermostat & Standby Off', category: 'energy', co2AvoidedKg: 0.9, energySavedKwh: 1.2, methodologyNote: 'CEA India grid baseline (0.71 kg CO2e/kWh).', createdAt: new Date().toISOString() },
  ],
};

let localCommunity: CommunityState = {
  privacyNotice: 'Community Pulse uses anonymised household participation counts only. Exact addresses are never shared.',
  attributionNote: 'Rankings reflect sustainable participation actions, not direct claims about citywide AQI reductions.',
  challenges: [
    { id: 'ch-transit', title: 'Car-Free Transit Week', description: 'Replace 3 solo car commutes with Metro, bus, or carpool this week.', neighbourhoodTag: 'Citywide Neighbourhoods', participantsCount: 184, targetActions: 500, completedActions: 342, joined: true },
    { id: 'ch-smokefree', title: 'Smoke-Free Indoor Evenings', description: 'Avoid incense, coils, and open indoor combustion for 7 evenings.', neighbourhoodTag: 'Household Air Shield', participantsCount: 129, targetActions: 300, completedActions: 215, joined: true },
    { id: 'ch-energy', title: 'Peak-Hour Grid Saver', description: 'Set HVAC/geysers to eco schedules during 18:00–22:00 peak load.', neighbourhoodTag: 'Sustainable Homes', participantsCount: 96, targetActions: 250, completedActions: 148, joined: false },
  ],
  leaderboard: [
    { rank: 1, household: 'Greenwood Apt #402 (Anonymised)', points: 420, streakDays: 14 },
    { rank: 2, household: 'Your Household (Private)', points: 365, streakDays: 9 },
    { rank: 3, household: 'Sector-13 Eco Collective', points: 340, streakDays: 11 },
  ],
};

let localAlerts: AlertItem[] = [
  { id: 'al-1', severity: 'critical', title: 'Morning Inversion Smog Advisory', message: 'Low wind speed is trapping fine particulates near ground level. Shift morning walks indoors and keep street-facing windows sealed.', source: 'AERIS Safety Rules + CPCB Advisory', timestamp: new Date().toISOString(), read: false },
  { id: 'al-2', severity: 'info', title: 'Daily LifeSync Routine Ready', message: 'Your personalised Morning-to-Night environmental plan is synced with current conditions.', source: 'LifeSync AI', timestamp: new Date().toISOString(), read: false },
];

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || !contentType.includes('application/json')) {
    throw new Error('Backend API unavailable');
  }
  return res.json() as Promise<T>;
}

async function withFallback<T>(fn: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback();
  }
}

export const api = {
  getProfile: () => withFallback(() => request<UserProfile>('/api/profile'), () => localProfile),
  updateProfile: (profile: Partial<UserProfile>) =>
    withFallback(
      () => request<UserProfile>('/api/profile', { method: 'PUT', body: JSON.stringify(profile) }),
      () => {
        localProfile = { ...localProfile, ...profile };
        return localProfile;
      }
    ),
  switchScenario: (cityId: DemoCityId | 'live') =>
    withFallback(
      () =>
        request<{ profile: UserProfile; environment: EnvironmentalSnapshot; planner: PlannerItem[] }>(
          `/api/profile/demo/${cityId}`,
          { method: 'POST' }
        ),
      () => {
        const target: DemoCityId = cityId === 'live' ? 'pune' : cityId;
        const meta = DEMO_META[target];
        localProfile = { ...localProfile, city: meta.city, neighbourhood: meta.neighbourhood, latitude: meta.lat, longitude: meta.lon, demoScenario: cityId === 'live' ? null : target };
        const environment = buildLocalEnv(target);
        return { profile: localProfile, environment, planner: localPlanner };
      }
    ),
  getEnvironment: () =>
    withFallback(
      () => request<{ environment: EnvironmentalSnapshot; safety: SafetyEvaluation }>('/api/environment'),
      () => {
        const environment = buildLocalEnv(localProfile.demoScenario || 'delhi');
        return { environment, safety: buildLocalSafety(environment) };
      }
    ),
  getPlanner: () =>
    withFallback(
      () => request<{ items: PlannerItem[]; safety: SafetyEvaluation }>('/api/planner'),
      () => ({ items: localPlanner, safety: buildLocalSafety(buildLocalEnv(localProfile.demoScenario || 'delhi')) })
    ),
  regeneratePlanner: () =>
    withFallback(
      () => request<{ items: PlannerItem[]; safety: SafetyEvaluation }>('/api/planner/regenerate', { method: 'POST' }),
      () => ({ items: localPlanner, safety: buildLocalSafety(buildLocalEnv(localProfile.demoScenario || 'delhi')) })
    ),
  updatePlannerStatus: (id: string, status: 'pending' | 'completed' | 'skipped') =>
    withFallback(
      () => request<{ item: PlannerItem; profile: UserProfile }>(`/api/planner/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
      () => {
        localPlanner = localPlanner.map((p) => (p.id === id ? { ...p, status } : p));
        const item = localPlanner.find((p) => p.id === id)!;
        if (status === 'completed') {
          localImpact = {
            totals: { ...localImpact.totals, co2AvoidedKg: Number((localImpact.totals.co2AvoidedKg + 1.1).toFixed(1)), completedActions: localImpact.totals.completedActions + 1 },
            entries: [{ id: `imp-${Date.now()}`, actionTitle: item.title, category: 'planner', co2AvoidedKg: 1.1, energySavedKwh: 0.4, methodologyNote: 'LifeSync AI completion.', createdAt: new Date().toISOString() }, ...localImpact.entries],
          };
        }
        return { item, profile: localProfile };
      }
    ),
  addCustomPlanner: (payload: { timeBlock: TimeBlock; timeSlot: string; title: string; detail: string }) =>
    withFallback(
      () => request<PlannerItem>('/api/planner/custom', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const item: PlannerItem = {
          id: `custom-${Date.now()}`, profileId: localProfile.id, timeBlock: payload.timeBlock, timeSlot: payload.timeSlot, title: payload.title, status: 'pending', isCustom: true,
          recommendation: { id: `rec-${Date.now()}`, title: payload.title, category: 'planning', recommendedAction: payload.detail || payload.title, reason: 'Custom household activity.', environmentalContext: 'Synced with LifeSync AI', expectedPracticalBenefit: 'Aligned with household schedule', estimatedImpact: 'Tracked in daily progress', confidenceAndLimitations: 'User-defined', alternatives: ['Adjust timing if needed'], priority: 'medium' },
        };
        localPlanner = [...localPlanner, item];
        return item;
      }
    ),
  assessRoom: (input: RoomAssessmentInput) =>
    withFallback<RoomRecommendation>(
      () => request<RoomRecommendation>('/api/airshield/assess', { method: 'POST', body: JSON.stringify(input) }),
      () => {
        const env = buildLocalEnv(localProfile.demoScenario || 'delhi');
        const openOk = env.readings.aqi <= 130 && !input.windowFacesTraffic;
        return {
          roomType: input.roomType,
          estimatedRiskLevel: (env.readings.aqi > 250 && !input.hasHepaPurifier ? 'high' : 'moderate') as RoomRecommendation['estimatedRiskLevel'],
          estimationDisclaimer: 'Estimated indoor risk based on outdoor AQI and room inputs. AERIS AI cannot measure indoor air without a dedicated sensor.',
          ventilationAdvice: {
            shouldOpenWindows: openOk,
            bestWindowTime: openOk ? '13:00 - 15:30' : 'Keep exterior windows closed; vent briefly only if cooking smoke builds up',
            reasoning: openOk ? 'Outdoor AQI and wind allow brief midday exchange.' : `Outdoor AQI (${env.readings.aqi}) or traffic-facing windows make passive opening counterproductive.`,
          },
          actions: [
            { title: input.hasHepaPurifier ? 'Run HEPA on Medium & Clean Pre-Filter' : 'Seal Window Gaps & Wet-Mop Floors', detail: 'Avoid dry sweeping and keep traffic-facing window frames sealed.', costTier: 'low_cost' as const, impact: 'Reduces indoor settled dust and smog infiltration.' },
            { title: 'Eliminate Indoor Combustion', detail: 'Avoid incense, candles, and mosquito coils inside closed rooms.', costTier: 'free' as const, impact: 'Prevents acute indoor PM2.5 spikes.' },
          ],
          safetyWarnings: ['Never use ozone-generating air purifiers or unvented heaters indoors.'],
        };
      }
    ),
  getEcoSwitch: () =>
    withFallback<{ options: EcoSwitchOption[] }>(
      () => request<{ options: EcoSwitchOption[] }>('/api/ecoswitch'),
      () => {
        const env = buildLocalEnv(localProfile.demoScenario || 'delhi');
        const allowCycle = env.readings.aqi <= 200;
        return {
          options: [
            { id: 'eco-metro', currentHabit: 'Solo petrol car commute (28 km/day)', alternativeAction: 'Switch 3 days/week to Metro / Electric Bus', category: 'commute' as const, suitableNow: true, suitabilityReason: 'Recommended even during severe smog (wear N95 during last-mile walk).', co2AvoidedKgPerWeek: 11.4, energySavedKwhPerWeek: 37.8, estimatedWeeklyCostDeltaInr: -420, convenienceScore: 8, practicalFeasibility: 'high' as const, environmentalBenefit: 'Cuts tailpipe PM2.5/NO2 along congested corridors.', assumptions: '28 km/day, 3 days/week; petrol car 0.171 vs metro 0.035 kg CO2e/km.', emissionFactorSource: 'DEFRA / India GHG Program (estimate)' },
            { id: 'eco-walk-cycle', currentHabit: 'Short car/two-wheeler trips (< 3 km)', alternativeAction: 'Walk or cycle on low-traffic neighbourhood lanes', category: 'commute' as const, suitableNow: allowCycle, suitabilityReason: allowCycle ? 'AQI permits light active travel.' : `Paused today by safety rule: AQI ${env.readings.aqi} is too high for outdoor cycling.`, co2AvoidedKgPerWeek: 3.1, energySavedKwhPerWeek: 9.2, estimatedWeeklyCostDeltaInr: -180, convenienceScore: allowCycle ? 7 : 2, practicalFeasibility: (allowCycle ? 'high' : 'challenging') as EcoSwitchOption['practicalFeasibility'], environmentalBenefit: 'Eliminates cold-start engine emissions.', assumptions: '6 short trips/week averaging 2.5 km.', emissionFactorSource: 'Standard short-trip factor (estimate)' },
            { id: 'eco-energy', currentHabit: 'Always-on geyser/AC/standby electronics', alternativeAction: 'Eco-thermostat (24°C) + smart power strip off-hours', category: 'energy' as const, suitableNow: true, suitabilityReason: 'Zero outdoor exposure; lowers electricity bills immediately.', co2AvoidedKgPerWeek: 5.0, energySavedKwhPerWeek: 7.0, estimatedWeeklyCostDeltaInr: -65, convenienceScore: 9, practicalFeasibility: 'high' as const, environmentalBenefit: 'Reduces peak thermal power demand.', assumptions: 'Saving 1 kWh/day at 0.71 kg CO2e/kWh.', emissionFactorSource: 'CEA India Grid Baseline (estimate)' },
          ],
        };
      }
    ),
  adoptEcoSwitch: (payload: { actionTitle: string; category: 'commute' | 'energy' | 'reusables' | 'planner' | 'airshield'; co2AvoidedKg: number; energySavedKwh: number; sustainableTripsCount: number; reusableSwapsCount: number; methodologyNote: string }) =>
    withFallback(
      () => request<{ entry: unknown; summary: ImpactSummary }>('/api/ecoswitch/adopt', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        localImpact = {
          totals: {
            co2AvoidedKg: Number((localImpact.totals.co2AvoidedKg + payload.co2AvoidedKg).toFixed(1)),
            energySavedKwh: Number((localImpact.totals.energySavedKwh + payload.energySavedKwh).toFixed(1)),
            sustainableTrips: localImpact.totals.sustainableTrips + payload.sustainableTripsCount,
            reusableSwaps: localImpact.totals.reusableSwaps + payload.reusableSwapsCount,
            completedActions: localImpact.totals.completedActions + 1,
          },
          entries: [{ id: `imp-${Date.now()}`, actionTitle: payload.actionTitle, category: payload.category, co2AvoidedKg: payload.co2AvoidedKg, energySavedKwh: payload.energySavedKwh, methodologyNote: payload.methodologyNote, createdAt: new Date().toISOString() }, ...localImpact.entries],
        };
        return { entry: localImpact.entries[0], summary: localImpact };
      }
    ),
  askCopilot: (question: string) =>
    withFallback<CopilotMessage>(
      () => request<CopilotMessage>('/api/copilot/chat', { method: 'POST', body: JSON.stringify({ question }) }),
      () => {
        const env = buildLocalEnv(localProfile.demoScenario || 'delhi');
        return {
          role: 'assistant' as const,
          content: `In ${env.location.city} (${env.location.neighbourhood}), current AQI is ${env.readings.aqi} (${env.readings.category}, PM2.5 ${env.readings.pm25} µg/m³). ${env.readings.aqi > 200 ? 'Shift outdoor cycling/walks indoors, keep street-facing windows closed, and use Metro/Bus with an N95 mask.' : 'Light outdoor activity is acceptable away from heavy traffic corridors.'}`,
          timestamp: new Date().toISOString(),
          dataCitations: [`${env.dataSource} (${env.dataOrigin})`],
          uncertaintyNote: 'Standalone demo response grounded in CPCB/WHO safety rules. Does not provide medical diagnoses.',
        };
      }
    ),
  getImpact: () => withFallback(() => request<ImpactSummary>('/api/impact'), () => localImpact),
  getCommunity: () => withFallback(() => request<CommunityState>('/api/community'), () => localCommunity),
  toggleChallenge: (id: string) =>
    withFallback(
      () => request<CommunityState>(`/api/community/${id}/toggle`, { method: 'POST' }),
      () => {
        localCommunity = {
          ...localCommunity,
          challenges: localCommunity.challenges.map((c) =>
            c.id === id ? { ...c, joined: !c.joined, participantsCount: c.joined ? c.participantsCount - 1 : c.participantsCount + 1 } : c
          ),
        };
        return localCommunity;
      }
    ),
  getAlerts: () => withFallback(() => request<{ alerts: AlertItem[] }>('/api/alerts'), () => ({ alerts: localAlerts })),
  markAlertRead: (id: string) =>
    withFallback(
      () => request<{ alerts: AlertItem[] }>(`/api/alerts/${id}/read`, { method: 'PATCH' }),
      () => {
        localAlerts = localAlerts.map((a) => (a.id === id ? { ...a, read: true } : a));
        return { alerts: localAlerts };
      }
    ),
};

export function getAqiBadgeClasses(aqi: number): string {
  if (aqi <= 50) return 'bg-emerald-100 text-emerald-900 border-emerald-300';
  if (aqi <= 100) return 'bg-green-100 text-green-900 border-green-300';
  if (aqi <= 200) return 'bg-amber-100 text-amber-900 border-amber-300';
  if (aqi <= 300) return 'bg-orange-100 text-orange-900 border-orange-300';
  if (aqi <= 400) return 'bg-red-100 text-red-900 border-red-300';
  return 'bg-rose-950 text-rose-100 border-rose-800';
}

export function getAqiHexColor(aqi: number): string {
  if (aqi <= 50) return '#10B981';
  if (aqi <= 100) return '#22C55E';
  if (aqi <= 200) return '#F59E0B';
  if (aqi <= 300) return '#F97316';
  if (aqi <= 400) return '#EF4444';
  return '#991B1B';
}
