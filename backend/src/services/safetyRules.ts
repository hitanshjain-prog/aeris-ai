import { EnvironmentalSnapshot, StructuredRecommendation } from '../types/domain.js';

export interface SafetyEvaluation {
  allowOutdoorExercise: boolean;
  allowNaturalVentilation: boolean;
  requireMaskAdvisory: boolean;
  severityTier: 'normal' | 'caution' | 'high_risk' | 'critical';
  officialAdvisory: string;
  appliedRules: string[];
}

export function evaluateDeterministicSafety(env: EnvironmentalSnapshot): SafetyEvaluation {
  const { aqi, pm25, windSpeedKmh } = env.readings;
  const appliedRules: string[] = [];

  let severityTier: SafetyEvaluation['severityTier'] = 'normal';
  let allowOutdoorExercise = true;
  let allowNaturalVentilation = true;
  let requireMaskAdvisory = false;
  let officialAdvisory =
    'Air quality is within acceptable bounds. Standard outdoor activities are permitted; prefer low-traffic routes.';

  if (aqi >= 301 || pm25 >= 150) {
    severityTier = 'critical';
    allowOutdoorExercise = false;
    allowNaturalVentilation = false;
    requireMaskAdvisory = true;
    officialAdvisory =
      'CPCB Very Poor/Severe Threshold: Strenuous outdoor activity is unsafe. Keep windows sealed, run HEPA filtration if available, and wear a well-fitted N95/FFP2 mask outdoors.';
    appliedRules.push(
      'RULE_CRITICAL_NO_OUTDOOR_EXERCISE (AQI >= 301 or PM2.5 >= 150)',
      'RULE_SEAL_WINDOWS_DURING_SMOG',
      'RULE_N95_MASK_REQUIRED_OUTDOORS'
    );
  } else if (aqi >= 201 || pm25 >= 90) {
    severityTier = 'high_risk';
    allowOutdoorExercise = false;
    allowNaturalVentilation = false;
    requireMaskAdvisory = true;
    officialAdvisory =
      'CPCB Poor Threshold: Avoid prolonged or vigorous outdoor exercise. Sensitive groups (children, elders) should stay indoors with filtered air.';
    appliedRules.push(
      'RULE_HIGH_RISK_SHIFT_EXERCISE_INDOORS (AQI >= 201 or PM2.5 >= 90)',
      'RULE_LIMIT_STREET_FACING_VENTILATION'
    );
  } else if (aqi >= 101 || pm25 >= 45) {
    severityTier = 'caution';
    allowOutdoorExercise = true;
    allowNaturalVentilation = windSpeedKmh >= 8;
    requireMaskAdvisory = false;
    officialAdvisory =
      'CPCB Moderate Threshold: Light outdoor activity is acceptable for most adults, but avoid peak traffic corridors and shift intense workouts to cleaner midday windows.';
    appliedRules.push('RULE_MODERATE_AVOID_PEAK_TRAFFIC_EXERCISE');
  } else {
    appliedRules.push('RULE_NORMAL_CONDITIONS');
  }

  return {
    allowOutdoorExercise,
    allowNaturalVentilation,
    requireMaskAdvisory,
    severityTier,
    officialAdvisory,
    appliedRules,
  };
}

export function enforceSafetyOnRecommendations(
  recs: StructuredRecommendation[],
  safety: SafetyEvaluation
): StructuredRecommendation[] {
  return recs.map((rec) => {
    const lowerAction = rec.recommendedAction.toLowerCase();
    const updated = { ...rec };

    // Block unsafe outdoor exercise during high_risk/critical
    if (
      !safety.allowOutdoorExercise &&
      rec.category === 'outdoor' &&
      (lowerAction.includes('run') ||
        lowerAction.includes('cycle') ||
        lowerAction.includes('jog') ||
        lowerAction.includes('outdoor workout'))
    ) {
      updated.recommendedAction =
        'Replace outdoor workout with a 25-minute indoor mobility, yoga, or bodyweight session away from street-facing windows.';
      updated.reason = `Overridden by safety rule: Outdoor AQI is too high for elevated breathing rates. ${rec.reason}`;
      updated.safetyRuleApplied = 'RULE_HIGH_RISK_SHIFT_EXERCISE_INDOORS';
      updated.priority = 'critical';
    }

    // Block unsafe ozone/ionizer claims
    if (lowerAction.includes('ozone') || lowerAction.includes('ionizer')) {
      updated.recommendedAction =
        'Use mechanical HEPA filtration or wet-mopping instead of ozone-generating devices.';
      updated.safetyRuleApplied = 'RULE_NO_UNSAFE_OZONE_PURIFICATION';
    }

    return updated;
  });
}
