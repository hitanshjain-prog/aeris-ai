export type DataOrigin = 'measured' | 'modelled_forecast' | 'simulated_demo';

export type AqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type DemoCityId = 'delhi' | 'pune' | 'mumbai' | 'bengaluru';

export interface FamilyMember {
  id: string;
  name: string;
  role: 'parent' | 'student' | 'child' | 'elder' | 'member';
  ageGroup: 'child' | 'teen' | 'adult' | 'senior';
  dailySchedule: string;
  commuteMode: 'car' | 'two_wheeler' | 'metro_bus' | 'walk_cycle' | 'wfh' | 'school_bus';
  outdoorSensitivity: 'standard' | 'elevated';
  privacyPrivateProfile: boolean;
}

export interface AdaptivePreferences {
  avoidOutdoorCyclingWhenPoor: boolean;
  preferPublicTransit: boolean;
  lateNightSchedule: boolean;
  limitedVentilation: boolean;
  preferLowCostIndoorFixes: boolean;
  skippedCategories: Record<string, number>;
  completedCategories: Record<string, number>;
}

export interface UserProfile {
  id: string;
  name: string;
  city: string;
  neighbourhood: string;
  latitude: number;
  longitude: number;
  locationPermissionGranted: boolean;
  householdSize: number;
  commuteDistanceKm: number;
  transportMethod: 'car' | 'two_wheeler' | 'metro_bus' | 'walk_cycle' | 'wfh';
  workTiming: string;
  dailyOutdoorActivities: string[];
  workMode: 'wfh' | 'office' | 'hybrid' | 'college';
  ventilationCondition: 'cross_ventilation' | 'single_side' | 'sealed_ac' | 'limited';
  indoorFiltration: 'hepa_purifier' | 'ac_filter' | 'exhaust_only' | 'none';
  roomConcerns: string[];
  sustainabilityGoals: string[];
  lifestylePreferences: string[];
  trafficProximity: 'high_traffic_road' | 'mixed_urban' | 'green_residential';
  familyMembers: FamilyMember[];
  adaptivePreferences: AdaptivePreferences;
  demoScenario?: DemoCityId | null;
}

export interface ForecastPoint {
  timestamp: string;
  hourLabel: string;
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  temperatureC: number;
  windSpeedKmh: number;
  dataOrigin: DataOrigin;
}

export interface StationPoint {
  id: string;
  name: string;
  neighbourhood: string;
  latitude: number;
  longitude: number;
  aqi: number;
  pm25: number;
  category: AqiCategory;
  dataOrigin: DataOrigin;
}

export interface EnvironmentalSnapshot {
  location: {
    city: string;
    neighbourhood: string;
    latitude: number;
    longitude: number;
  };
  readings: {
    aqi: number;
    aqiStandard: 'CPCB_IND' | 'US_EPA';
    category: AqiCategory;
    pm25: number;
    pm10: number;
    no2: number;
    so2: number;
    co: number;
    ozone: number;
    temperatureC: number;
    humidityPct: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
  };
  dataOrigin: DataOrigin;
  dataSource: string;
  lastUpdated: string;
  confidence: 'high' | 'moderate' | 'demo_simulation';
  availabilityNote: string;
  interpretation: {
    headline: string;
    whatItMeans: string;
    elevatedPollutants: Array<{
      name: string;
      value: string;
      whoGuideline: string;
      status: 'elevated' | 'moderate' | 'within_guideline';
    }>;
    contributingFactors: string[];
    immediateChanges: string[];
    officialAdvisoryNote: string;
  };
  hourlyForecast: ForecastPoint[];
  nearbyStations: StationPoint[];
}

export interface SafetyEvaluation {
  allowOutdoorExercise: boolean;
  allowNaturalVentilation: boolean;
  requireMaskAdvisory: boolean;
  severityTier: 'normal' | 'caution' | 'high_risk' | 'critical';
  officialAdvisory: string;
  appliedRules: string[];
}

export interface StructuredRecommendation {
  id: string;
  title: string;
  category: 'commute' | 'outdoor' | 'indoor' | 'ventilation' | 'energy' | 'family' | 'planning';
  recommendedAction: string;
  reason: string;
  environmentalContext: string;
  expectedPracticalBenefit: string;
  estimatedImpact: string;
  confidenceAndLimitations: string;
  alternatives: string[];
  safetyRuleApplied?: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export type TimeBlock = 'morning' | 'afternoon' | 'evening' | 'night';

export interface PlannerItem {
  id: string;
  profileId: string;
  timeBlock: TimeBlock;
  timeSlot: string;
  title: string;
  status: 'pending' | 'completed' | 'skipped';
  isCustom: boolean;
  recommendation: StructuredRecommendation;
}

export interface RoomAssessmentInput {
  roomType: 'bedroom' | 'living_room' | 'kitchen' | 'study_room' | 'childrens_room';
  hasWindow: boolean;
  windowFacesTraffic: boolean;
  hasExhaustFan: boolean;
  hasHepaPurifier: boolean;
  cookingFuel?: 'lpg' | 'induction' | 'mixed';
  recentDustOrDampness: boolean;
  occupantsCount: number;
}

export interface RoomRecommendation {
  roomType: RoomAssessmentInput['roomType'];
  estimatedRiskLevel: 'low' | 'moderate' | 'elevated' | 'high';
  estimationDisclaimer: string;
  ventilationAdvice: {
    shouldOpenWindows: boolean;
    bestWindowTime: string;
    reasoning: string;
  };
  actions: Array<{
    title: string;
    detail: string;
    costTier: 'free' | 'low_cost' | 'equipment';
    impact: string;
  }>;
  safetyWarnings: string[];
}

export interface EcoSwitchOption {
  id: string;
  currentHabit: string;
  alternativeAction: string;
  category: 'commute' | 'errands' | 'energy' | 'reusables' | 'idling';
  suitableNow: boolean;
  suitabilityReason: string;
  co2AvoidedKgPerWeek: number;
  energySavedKwhPerWeek: number;
  estimatedWeeklyCostDeltaInr: number;
  convenienceScore: number;
  practicalFeasibility: 'high' | 'moderate' | 'challenging';
  environmentalBenefit: string;
  assumptions: string;
  emissionFactorSource: string;
}

export interface ImpactSummary {
  totals: {
    co2AvoidedKg: number;
    energySavedKwh: number;
    sustainableTrips: number;
    reusableSwaps: number;
    completedActions: number;
  };
  entries: Array<{
    id: string;
    actionTitle: string;
    category: string;
    co2AvoidedKg: number;
    energySavedKwh: number;
    methodologyNote: string;
    createdAt: string;
  }>;
}

export interface CommunityState {
  privacyNotice: string;
  attributionNote: string;
  challenges: Array<{
    id: string;
    title: string;
    description: string;
    neighbourhoodTag: string;
    participantsCount: number;
    targetActions: number;
    completedActions: number;
    joined: boolean;
  }>;
  leaderboard: Array<{
    rank: number;
    household: string;
    points: number;
    streakDays: number;
  }>;
}

export interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info' | 'milestone';
  title: string;
  message: string;
  source: string;
  timestamp: string;
  read: boolean;
}

export interface CopilotMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  recommendations?: StructuredRecommendation[];
  dataCitations?: string[];
  uncertaintyNote?: string;
}
