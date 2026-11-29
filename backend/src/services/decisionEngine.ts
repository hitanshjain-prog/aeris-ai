import { z } from 'zod';
import {
  CopilotMessage,
  EcoSwitchOption,
  EnvironmentalSnapshot,
  PlannerItem,
  RoomAssessmentInput,
  RoomRecommendation,
  StructuredRecommendation,
  TimeBlock,
  UserProfile,
} from '../types/domain.js';
import { enforceSafetyOnRecommendations, evaluateDeterministicSafety } from './safetyRules.js';

const StructuredRecSchema = z.object({
  title: z.string().min(3),
  category: z.enum(['commute', 'outdoor', 'indoor', 'ventilation', 'energy', 'family', 'planning']),
  recommendedAction: z.string().min(5),
  reason: z.string().min(5),
  environmentalContext: z.string().min(3),
  expectedPracticalBenefit: z.string().min(3),
  estimatedImpact: z.string().min(3),
  confidenceAndLimitations: z.string().min(3),
  alternatives: z.array(z.string()).min(1),
  priority: z.enum(['critical', 'high', 'medium', 'low']),
});

async function callConfiguredLlm(systemPrompt: string, userPrompt: string): Promise<string | null> {
  const provider = process.env.LLM_PROVIDER || 'gemini';
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (provider === 'gemini' && geminiKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.35, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  }

  if (provider === 'openai' && openaiKey) {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? null;
  }

  return null;
}

export function generatePersonalizedRoutine(
  profile: UserProfile,
  env: EnvironmentalSnapshot
): PlannerItem[] {
  const safety = evaluateDeterministicSafety(env);
  const { aqi, pm25, windSpeedKmh, temperatureC } = env.readings;
  const adaptive = profile.adaptivePreferences;
  const isPoor = aqi > 200;
  const isModerate = aqi > 100 && aqi <= 200;
  const prefersTransit = adaptive.preferPublicTransit || profile.transportMethod === 'metro_bus';
  const avoidCycling = adaptive.avoidOutdoorCyclingWhenPoor || isPoor;
  const lowCostMode = adaptive.preferLowCostIndoorFixes;

  const buildItem = (
    idx: number,
    timeBlock: TimeBlock,
    timeSlot: string,
    rec: Omit<StructuredRecommendation, 'id'>
  ): PlannerItem => ({
    id: `plan-${timeBlock}-${idx}-${Date.now()}`,
    profileId: profile.id,
    timeBlock,
    timeSlot,
    title: rec.title,
    status: 'pending',
    isCustom: false,
    recommendation: {
      id: `rec-${timeBlock}-${idx}`,
      ...rec,
    },
  });

  const morningOutdoor: Omit<StructuredRecommendation, 'id'> = !safety.allowOutdoorExercise
    ? {
        title: 'Indoor Mobility & Breathing Routine',
        category: 'outdoor',
        recommendedAction:
          'Skip outdoor morning walk/cycling and do a 20-minute indoor stretching or yoga session away from street-facing windows.',
        reason: `AQI is ${aqi} (${env.readings.category}) with PM2.5 at ${pm25} µg/m³. Elevated breathing outdoors increases fine-particulate inhalation.`,
        environmentalContext: `PM2.5: ${pm25} µg/m³ | Wind: ${windSpeedKmh} km/h | ${env.dataOrigin}`,
        expectedPracticalBenefit: 'Avoids peak morning inversion smog exposure for the household.',
        estimatedImpact: 'Reduces estimated morning particulate exposure window by ~45 minutes.',
        confidenceAndLimitations:
          'High confidence based on CPCB threshold rules. Does not replace medical advice.',
        alternatives: [
          'Light indoor treadmill or resistance bands',
          'Short 10-min afternoon walk if AQI drops below 150',
        ],
        safetyRuleApplied: safety.appliedRules[0],
        priority: 'critical',
      }
    : {
        title: avoidCycling ? 'Low-Traffic Morning Walk' : 'Clean-Route Morning Walk or Cycle',
        category: 'outdoor',
        recommendedAction:
          profile.trafficProximity === 'high_traffic_road'
            ? 'Take your morning walk inside a neighbourhood park or tree-lined lane away from main arterial roads.'
            : 'Complete a 30-minute morning walk or cycle before rush-hour traffic peaks.',
        reason: `Current AQI is ${aqi} (${env.readings.category}). Staying away from main roads cuts direct tailpipe NO2 exposure.`,
        environmentalContext: `AQI ${aqi} | NO2 ${env.readings.no2} µg/m³ | Temp ${temperatureC}°C`,
        expectedPracticalBenefit: 'Maintains daily fitness while minimizing roadside exhaust intake.',
        estimatedImpact: 'Zero-emission outdoor routine.',
        confidenceAndLimitations: 'Street-level concentrations near intersections can be higher than area averages.',
        alternatives: ['Indoor yoga if respiratory discomfort is felt', 'Shift to midday park walk'],
        priority: 'medium',
      };

  const commuteRec: Omit<StructuredRecommendation, 'id'> =
    profile.workMode === 'wfh'
      ? {
          title: 'Zero-Commute WFH Setup & Air Check',
          category: 'indoor',
          recommendedAction:
            'Set up your study/work desk in an interior room, seal window gaps with a damp cloth or draft strip if smoky, and batch any errands for afternoon.',
          reason: `Working from home in ${profile.neighbourhood} avoids ${profile.commuteDistanceKm * 2} km of round-trip traffic exposure.`,
          environmentalContext: `AQI ${aqi} | Household size: ${profile.householdSize}`,
          expectedPracticalBenefit: 'Eliminates daily traffic exhaust exposure and saves commute time.',
          estimatedImpact: `~${(profile.commuteDistanceKm * 2 * 0.17).toFixed(1)} kg CO2e avoided vs solo petrol car.`,
          confidenceAndLimitations: 'Estimated using standard passenger car emission factor (0.17 kg CO2e/km).',
          alternatives: ['Work from a filtered coworking space if home ventilation is poor'],
          priority: 'high',
        }
      : {
          title: prefersTransit || isPoor ? 'Switch Commute to Metro / Public Transit' : 'Combined Low-Emission Commute',
          category: 'commute',
          recommendedAction:
            isPoor
              ? `Wear an N95/FFP2 mask on the walk to transit and take the Metro/AC Bus for your ${profile.commuteDistanceKm} km commute instead of a private car or two-wheeler.`
              : `Use Metro/Bus or carpool for your ${profile.commuteDistanceKm} km commute (${profile.workTiming}).`,
          reason: `Tailored to your ${profile.commuteDistanceKm} km ${profile.transportMethod} commute. Public transit cuts per-passenger emissions and avoids open two-wheeler exhaust exposure.`,
          environmentalContext: `AQI ${aqi} | Commute: ${profile.commuteDistanceKm} km | Mode: ${profile.transportMethod}`,
          expectedPracticalBenefit: 'Cuts personal traffic stress and lowers exposure during rush hour.',
          estimatedImpact: `~${(profile.commuteDistanceKm * 2 * 0.12).toFixed(1)} kg CO2e saved today vs solo car.`,
          confidenceAndLimitations: 'Assumes metro/bus route availability along your corridor.',
          alternatives: ['Carpool with colleagues', 'Work from home if hybrid policy allows'],
          priority: isPoor ? 'critical' : 'high',
        };

  const afternoonRec: Omit<StructuredRecommendation, 'id'> = {
    title: safety.allowNaturalVentilation
      ? 'Midday Cross-Ventilation Window (13:00 - 15:30)'
      : 'Keep Windows Closed & Run Kitchen Exhaust',
    category: 'ventilation',
    recommendedAction: safety.allowNaturalVentilation
      ? `Open opposite windows for 20 minutes between 13:00 and 15:30 when wind (${windSpeedKmh} km/h) aids dispersion, then close before evening traffic.`
      : `Keep exterior windows closed during afternoon cooking/work. Run kitchen exhaust fan and cover pans while cooking to trap PM2.5 indoors.`,
    reason: safety.allowNaturalVentilation
      ? 'Midday thermal mixing typically lowers surface particulate concentration compared to early morning.'
      : `Outdoor AQI (${aqi}) is too elevated for passive window ventilation without filtration.`,
    environmentalContext: `Outdoor AQI ${aqi} | Home ventilation: ${profile.ventilationCondition}`,
    expectedPracticalBenefit: 'Prevents indoor CO2 buildup or blocks outdoor smog infiltration.',
    estimatedImpact: 'Supports healthier indoor air exchange without unnecessary AC energy waste.',
    confidenceAndLimitations:
      'Guidance is an estimate based on outdoor conditions; indoor air is not directly measured without an indoor sensor.',
    alternatives: [
      lowCostMode
        ? 'Wet-wipe high-dust surfaces with a damp microfiber cloth'
        : 'Run HEPA purifier on medium fan speed',
    ],
    priority: 'high',
  };

  const eveningRec: Omit<StructuredRecommendation, 'id'> = {
    title: isPoor || isModerate ? 'Evening Smog Lock-In & Wet Dusting' : 'Energy-Smart Evening Cooling & Errand Batch',
    category: 'energy',
    recommendedAction: isPoor
      ? 'Complete any grocery errands in one combined trip before 17:30, switch off standby appliances, and use damp mopping instead of dry sweeping.'
      : 'Combine evening errands into one walking/transit loop and set AC/heating to eco-band (24-25°C) to cut household electricity load.',
    reason:
      'Dry sweeping resuspends settled PM10/PM2.5 indoors; evening inversion often raises urban smog after sunset.',
    environmentalContext: `Evening forecast trend | Household: ${profile.householdSize} members`,
    expectedPracticalBenefit: 'Keeps indoor settled dust out of breathing zones and trims utility bills.',
    estimatedImpact: '~1.2 kWh energy & ~0.9 kg CO2e saved via appliance & trip batching.',
    confidenceAndLimitations: 'Energy estimate uses Indian grid factor (0.71 kg CO2e/kWh).',
    alternatives: ['Order consolidated weekly delivery instead of multiple solo trips'],
    priority: 'medium',
  };

  const nightRec: Omit<StructuredRecommendation, 'id'> = {
    title: 'Bedroom Air Prep & Next-Day Briefing',
    category: 'family',
    recommendedAction:
      profile.indoorFiltration === 'hepa_purifier'
        ? `Run HEPA purifier in ${profile.familyMembers.some((m) => m.ageGroup === 'child') ? "the Children's Room / Bedroom" : 'the Bedroom'} 45 minutes before sleep on sleep/low mode, avoid incense/candles, and check tomorrow's forecast.`
        : 'Keep bedroom doors/windows sealed against night smog, avoid agarbatti/mosquito coils indoors, and prep N95 masks + transit pass for tomorrow.',
    reason:
      'Combustion sources (incense, coils, candles) spike indoor PM2.5 dramatically in closed bedrooms overnight.',
    environmentalContext: `Nighttime AQI ${aqi} | Filtration: ${profile.indoorFiltration}`,
    expectedPracticalBenefit: 'Protects overnight recovery, especially for children and sensitive family members.',
    estimatedImpact: 'Eliminates avoidable overnight indoor combustion particulates.',
    confidenceAndLimitations: 'Estimated indoor source reduction; actual bedroom PM2.5 requires a dedicated sensor.',
    alternatives: ['Place a DIY box-fan MERV-13 filter if HEPA purifier is unavailable'],
    priority: 'high',
  };

  const items = [
    buildItem(1, 'morning', '06:45 - 07:30', morningOutdoor),
    buildItem(2, 'morning', profile.workTiming.split('-')[0]?.trim() || '08:30', commuteRec),
    buildItem(3, 'afternoon', '13:30 - 15:00', afternoonRec),
    buildItem(4, 'evening', '17:30 - 19:30', eveningRec),
    buildItem(5, 'night', '21:30 - 22:30', nightRec),
  ];

  // Enforce deterministic safety rules across all items
  const safeRecs = enforceSafetyOnRecommendations(
    items.map((i) => i.recommendation),
    safety
  );
  items.forEach((item, idx) => {
    item.recommendation = safeRecs[idx];
    item.title = safeRecs[idx].title;
  });

  return items;
}

export function generateRoomAssessment(
  input: RoomAssessmentInput,
  env: EnvironmentalSnapshot,
  profile: UserProfile
): RoomRecommendation {
  const safety = evaluateDeterministicSafety(env);
  const { aqi, pm25, humidityPct } = env.readings;

  let riskScore = 0;
  if (aqi > 250) riskScore += 3;
  else if (aqi > 150) riskScore += 2;
  else if (aqi > 80) riskScore += 1;

  if (input.windowFacesTraffic) riskScore += 1;
  if (input.recentDustOrDampness) riskScore += 1;
  if (input.roomType === 'kitchen' && !input.hasExhaustFan) riskScore += 2;
  if (input.hasHepaPurifier) riskScore = Math.max(0, riskScore - 2);

  const estimatedRiskLevel: RoomRecommendation['estimatedRiskLevel'] =
    riskScore >= 4 ? 'high' : riskScore >= 3 ? 'elevated' : riskScore >= 1 ? 'moderate' : 'low';

  const shouldOpenWindows =
    safety.allowNaturalVentilation && !input.windowFacesTraffic && aqi < 130;

  const actions: RoomRecommendation['actions'] = [];

  if (input.roomType === 'kitchen') {
    actions.push({
      title: input.hasExhaustFan
        ? 'Run Exhaust 5 Min Before & 15 Min After Cooking'
        : 'Cross-Ventilate Kitchen During Frying/Tadka',
      detail:
        'High-heat cooking generates ultrafine PM2.5 and NO2. Use back burners, cover lids, and keep interior bedroom doors closed while cooking.',
      costTier: 'free',
      impact: 'Substantially lowers peak cooking smoke spread to living areas.',
    });
  }

  if (input.hasHepaPurifier) {
    actions.push({
      title: 'Optimize HEPA Placement & Pre-Filter Cleaning',
      detail:
        'Place purifier 1–2 feet from walls with unobstructed intake. Vacuum the outer mesh pre-filter every 2 weeks during winter smog.',
      costTier: 'free',
      impact: 'Maintains rated CADR airflow and extends HEPA cartridge life.',
    });
  } else {
    actions.push({
      title: profile.adaptivePreferences.preferLowCostIndoorFixes
        ? 'Seal Window Gaps & Use Damp Microfiber Cleaning'
        : 'Consider a True-HEPA (H13) Purifier for Sleeping Quarters',
      detail:
        'Use rolled towels or weatherstripping on drafty window frames facing traffic, and wet-mop floors instead of dry sweeping.',
      costTier: 'low_cost',
      impact: 'Reduces resuspended dust and outdoor smog infiltration at minimal cost.',
    });
  }

  if (input.recentDustOrDampness || humidityPct > 72) {
    actions.push({
      title: 'Control Indoor Dampness & Dust Reservoirs',
      detail:
        'Wash bedding in hot water weekly, avoid drying heavy laundry indoors in unventilated rooms, and wipe visible condensation.',
      costTier: 'free',
      impact: 'Reduces mold spore and dust-mite allergen triggers.',
    });
  }

  actions.push({
    title: 'Eliminate Indoor Combustion Sources',
    detail:
      'Avoid incense sticks (agarbatti), scented candles, and mosquito coils inside closed rooms—use electric liquid vaporizers or screens instead.',
    costTier: 'free',
    impact: 'Prevents acute indoor PM2.5 spikes.',
  });

  return {
    roomType: input.roomType,
    estimatedRiskLevel,
    estimationDisclaimer:
      'Estimated indoor risk based on outdoor AQI, room inputs, and building science principles. Outdoor AQI does not equal indoor AQI, and AERIS AI cannot measure actual indoor air quality without a connected indoor sensor.',
    ventilationAdvice: {
      shouldOpenWindows,
      bestWindowTime: shouldOpenWindows
        ? '13:00 - 15:30 (lowest traffic & best wind mixing)'
        : 'Keep exterior windows closed; ventilate briefly only if cooking smoke builds up',
      reasoning: shouldOpenWindows
        ? `Outdoor AQI (${aqi}) and wind (${env.readings.windSpeedKmh} km/h) allow brief midday air exchange.`
        : `Outdoor AQI (${aqi}, PM2.5 ${pm25} µg/m³) or traffic-facing windows make passive opening counterproductive right now.`,
    },
    actions,
    safetyWarnings: [
      'Never use ozone-generating "air purifiers" or unvented indoor heaters; ozone irritates lungs.',
      'Do not rely on houseplants alone to meaningfully clean winter smog particulates.',
    ],
  };
}

export function generateEcoSwitchOptions(
  profile: UserProfile,
  env: EnvironmentalSnapshot
): EcoSwitchOption[] {
  const safety = evaluateDeterministicSafety(env);
  const dist = profile.commuteDistanceKm;
  const isPoor = env.readings.aqi > 200;

  return [
    {
      id: 'eco-metro',
      currentHabit: `Solo petrol car commute (${dist * 2} km/day)`,
      alternativeAction: 'Switch 3 days/week to Metro / Electric Bus',
      category: 'commute',
      suitableNow: true,
      suitabilityReason: isPoor
        ? 'Recommended even during severe smog (wear N95 during last-mile walk).'
        : 'Ideal balance of emissions reduction and predictable travel time.',
      co2AvoidedKgPerWeek: Number((dist * 2 * 3 * (0.171 - 0.035)).toFixed(1)),
      energySavedKwhPerWeek: Number((dist * 2 * 3 * 0.45).toFixed(1)),
      estimatedWeeklyCostDeltaInr: -420,
      convenienceScore: 8,
      practicalFeasibility: 'high',
      environmentalBenefit: 'Cuts tailpipe PM2.5/NO2 along congested corridors and reduces weekly CO2e.',
      assumptions: `Assumes ${dist * 2} km round-trip, 3 days/week; petrol car 0.171 kg CO2e/km vs urban rail/bus 0.035 kg CO2e/km.`,
      emissionFactorSource: 'DEFRA / India GHG Program Transport Emission Factors (estimate)',
    },
    {
      id: 'eco-walk-cycle',
      currentHabit: 'Short car/two-wheeler trips (< 3 km)',
      alternativeAction: 'Walk or cycle on low-traffic neighbourhood lanes',
      category: 'commute',
      suitableNow: safety.allowOutdoorExercise,
      suitabilityReason: safety.allowOutdoorExercise
        ? `Current AQI (${env.readings.aqi}) permits light active travel.`
        : `Paused today by safety rule: AQI ${env.readings.aqi} is too high for outdoor cycling.`,
      co2AvoidedKgPerWeek: 3.1,
      energySavedKwhPerWeek: 9.2,
      estimatedWeeklyCostDeltaInr: -180,
      convenienceScore: safety.allowOutdoorExercise ? 7 : 2,
      practicalFeasibility: safety.allowOutdoorExercise ? 'high' : 'challenging',
      environmentalBenefit: 'Eliminates cold-start engine emissions (which are highest on short trips).',
      assumptions: 'Assumes 6 short trips/week averaging 2.5 km each.',
      emissionFactorSource: 'Standard short-trip cold-start petrol factor (estimate)',
    },
    {
      id: 'eco-errands',
      currentHabit: 'Separate daily grocery & errand drives',
      alternativeAction: 'Batch errands into 1 combined evening loop',
      category: 'errands',
      suitableNow: true,
      suitabilityReason: 'Works in all AQI conditions and reduces total outdoor exposure time.',
      co2AvoidedKgPerWeek: 2.4,
      energySavedKwhPerWeek: 7.0,
      estimatedWeeklyCostDeltaInr: -150,
      convenienceScore: 9,
      practicalFeasibility: 'high',
      environmentalBenefit: 'Avoids 3–4 cold engine starts and reduces neighbourhood congestion.',
      assumptions: 'Assumes consolidating 4 separate 3.5 km trips into 1 combined 5 km loop.',
      emissionFactorSource: 'India GHG Program Passenger Vehicle Factor (estimate)',
    },
    {
      id: 'eco-energy',
      currentHabit: 'Always-on geyser/AC/standby electronics',
      alternativeAction: 'Eco-thermostat (24°C) + smart power strip off-hours',
      category: 'energy',
      suitableNow: true,
      suitabilityReason: 'Zero outdoor exposure; lowers household electricity bills immediately.',
      co2AvoidedKgPerWeek: 5.0,
      energySavedKwhPerWeek: 7.0,
      estimatedWeeklyCostDeltaInr: -65,
      convenienceScore: 9,
      practicalFeasibility: 'high',
      environmentalBenefit: 'Reduces peak thermal power plant demand.',
      assumptions: 'Assumes saving 1 kWh/day at 0.71 kg CO2e/kWh (CEA India grid average).',
      emissionFactorSource: 'Central Electricity Authority (CEA) India Grid Baseline (estimate)',
    },
    {
      id: 'eco-reusable',
      currentHabit: 'Single-use takeaway containers & bottled water',
      alternativeAction: 'Steel tiffin/bottle kit for office & college',
      category: 'reusables',
      suitableNow: true,
      suitabilityReason: 'Simple daily habit for commuting family members.',
      co2AvoidedKgPerWeek: 1.4,
      energySavedKwhPerWeek: 3.5,
      estimatedWeeklyCostDeltaInr: -120,
      convenienceScore: 8,
      practicalFeasibility: 'high',
      environmentalBenefit: 'Cuts plastic packaging waste and downstream incineration/landfill emissions.',
      assumptions: 'Assumes replacing 8 single-use items/week (~0.17 kg CO2e lifecycle each).',
      emissionFactorSource: 'Lifecycle packaging average (estimate)',
    },
  ];
}

export async function generateCopilotReply(
  question: string,
  profile: UserProfile,
  env: EnvironmentalSnapshot,
  planner: PlannerItem[]
): Promise<CopilotMessage> {
  const safety = evaluateDeterministicSafety(env);
  const completedCount = planner.filter((p) => p.status === 'completed').length;

  const systemPrompt = `You are AERIS Copilot, an accurate, concise environmental intelligence assistant.
Rules:
1. Reference the exact provided environmental readings and user profile. Never invent live readings or claim indoor air is measured without a sensor.
2. Never provide medical diagnoses. Prioritize official CPCB/WHO health advisories.
3. Enforce deterministic safety: ${safety.officialAdvisory}
4. Return valid JSON with keys: answer (string), recommendations (array of up to 2 structured recommendation objects), dataCitations (string[]), uncertaintyNote (string).`;

  const userPrompt = JSON.stringify({
    question,
    location: env.location,
    dataOrigin: env.dataOrigin,
    readings: env.readings,
    profileSummary: {
      householdSize: profile.householdSize,
      commuteDistanceKm: profile.commuteDistanceKm,
      transportMethod: profile.transportMethod,
      workMode: profile.workMode,
      ventilationCondition: profile.ventilationCondition,
      indoorFiltration: profile.indoorFiltration,
      completedPlannerItemsToday: completedCount,
    },
  });

  try {
    const raw = await callConfiguredLlm(systemPrompt, userPrompt);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        answer?: string;
        recommendations?: unknown[];
        dataCitations?: string[];
        uncertaintyNote?: string;
      };
      const validRecs: StructuredRecommendation[] = [];
      for (const r of parsed.recommendations ?? []) {
        const check = StructuredRecSchema.safeParse(r);
        if (check.success) {
          validRecs.push({ id: `copilot-rec-${Date.now()}`, ...check.data });
        }
      }
      if (parsed.answer) {
        return {
          role: 'assistant',
          content: parsed.answer,
          timestamp: new Date().toISOString(),
          recommendations: enforceSafetyOnRecommendations(validRecs, safety),
          dataCitations: parsed.dataCitations ?? [
            `${env.dataSource} (${env.dataOrigin})`,
            `AQI ${env.readings.aqi} (${env.readings.category}), PM2.5 ${env.readings.pm25} µg/m³`,
          ],
          uncertaintyNote:
            parsed.uncertaintyNote ??
            'Outdoor readings reflect regional/demo data; indoor levels are estimated, not directly measured.',
        };
      }
    }
  } catch {
    // Fall through to deterministic contextual engine
  }

  // Deterministic, context-aware fallback engine (works 100% without external LLM key)
  const q = question.toLowerCase();
  const { aqi, pm25, pm10, no2, windSpeedKmh, humidityPct } = env.readings;
  let answer = '';
  const recs: StructuredRecommendation[] = [];

  if (q.includes('window') || q.includes('ventilat')) {
    answer = safety.allowNaturalVentilation
      ? `Yes, brief cross-ventilation is suitable right now in ${env.location.neighbourhood}. Current AQI is ${aqi} (${env.readings.category}) with wind at ${windSpeedKmh} km/h. Open opposite windows for 15–20 minutes away from peak traffic, then close before evening.`
      : `Keep exterior windows closed right now in ${env.location.neighbourhood}. Outdoor AQI is ${aqi} (${env.readings.category}, PM2.5 ${pm25} µg/m³) and wind is ${windSpeedKmh} km/h, so opening windows will draw outdoor smog inside. Use your kitchen exhaust during cooking and ${profile.indoorFiltration === 'hepa_purifier' ? 'run your HEPA purifier on medium.' : 'seal window gaps with a damp cloth or draft strip.'}`;
  } else if (q.includes('cycl') || q.includes('run') || q.includes('walk') || q.includes('exercise')) {
    answer = safety.allowOutdoorExercise
      ? `Light outdoor walking or cycling is acceptable in ${env.location.neighbourhood} (AQI ${aqi}, PM2.5 ${pm25} µg/m³), provided you stick to park or low-traffic lanes away from arterial NO2 (${no2} µg/m³).`
      : `No—today is not suitable for outdoor cycling or strenuous exercise in ${env.location.neighbourhood}. AQI is ${aqi} (${env.readings.category}) with PM2.5 at ${pm25} µg/m³. Under CPCB safety thresholds, elevated breathing outdoors increases fine-particulate intake. Switch to a 20–30 minute indoor mobility or bodyweight workout instead.`;
  } else if (q.includes('commute') || q.includes('travel') || q.includes('office')) {
    answer = `For your ${profile.commuteDistanceKm} km commute (${profile.workTiming}), ${aqi > 200 ? 'switching from private car/two-wheeler to Metro or AC Bus with an N95 mask is strongly recommended' : 'Metro/Bus or carpooling is your lowest-emission option today'}. Switching 3 days/week saves ~${(profile.commuteDistanceKm * 2 * 3 * 0.136).toFixed(1)} kg CO2e/week.`;
  } else if (q.includes('bedroom') || q.includes('indoor') || q.includes('home')) {
    answer = `To protect your ${profile.householdSize}-person household indoors: (1) Keep street-facing windows sealed during peak smog; (2) Avoid incense, candles, and dry sweeping; (3) ${profile.indoorFiltration === 'hepa_purifier' ? 'Run your HEPA purifier 45 min before bedtime' : 'Wet-mop floors and seal bedroom door gaps'}. Note: AERIS estimates indoor risk without claiming to measure indoor air without a sensor.`;
  } else if (q.includes('why') || q.includes('pm2.5') || q.includes('high') || q.includes('smog')) {
    answer = `In ${env.location.city} (${env.location.neighbourhood}), AQI is currently ${aqi} (${env.readings.category}) driven primarily by PM2.5 (${pm25} µg/m³) and PM10 (${pm10} µg/m³). ${windSpeedKmh < 6 ? `Calm wind (${windSpeedKmh} km/h)` : `Wind (${windSpeedKmh} km/h)`} and ${humidityPct}% humidity alongside urban traffic emissions are key contributors.`;
  } else {
    answer = `Here is your live environmental briefing for ${env.location.city} (${env.location.neighbourhood}): AQI is ${aqi} (${env.readings.category}, PM2.5 ${pm25} µg/m³). You have completed ${completedCount}/${planner.length} LifeSync actions today. ${safety.officialAdvisory}`;
  }

  return {
    role: 'assistant',
    content: answer,
    timestamp: new Date().toISOString(),
    recommendations: recs,
    dataCitations: [
      `${env.dataSource} (${env.dataOrigin})`,
      `AQI ${aqi} (${env.readings.category}) · PM2.5 ${pm25} µg/m³ · Wind ${windSpeedKmh} km/h`,
    ],
    uncertaintyNote:
      'Responses combine deterministic CPCB/WHO safety rules with your saved profile. AERIS AI does not provide medical diagnoses.',
  };
}
