import {
  AqiCategory,
  DemoCityId,
  EnvironmentalSnapshot,
  ForecastPoint,
  StationPoint,
  UserProfile,
} from '../types/domain.js';

export function getAqiCategory(aqi: number): AqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

export const DEMO_CITIES: Record<
  DemoCityId,
  {
    city: string;
    neighbourhood: string;
    latitude: number;
    longitude: number;
    scenarioTitle: string;
    scenarioSummary: string;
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
    aqi: number;
    hourlyCurve: number[];
  }
> = {
  delhi: {
    city: 'Delhi',
    neighbourhood: 'Rohini Sector 13',
    latitude: 28.7041,
    longitude: 77.1025,
    scenarioTitle: 'Severe Winter Smog & Thermal Inversion',
    scenarioSummary:
      'Calm winds (3.2 km/h) and low morning temperatures trap vehicular exhaust, biomass smoke, and regional particulate haze close to ground level.',
    pm25: 238,
    pm10: 362,
    no2: 94,
    so2: 26,
    co: 2450,
    ozone: 38,
    temperatureC: 11.4,
    humidityPct: 84,
    windSpeedKmh: 3.2,
    windDirectionDeg: 305,
    aqi: 388,
    hourlyCurve: [395, 408, 412, 388, 355, 318, 290, 275, 282, 310, 348, 378],
  },
  pune: {
    city: 'Pune',
    neighbourhood: 'Kothrud',
    latitude: 18.5074,
    longitude: 73.8077,
    scenarioTitle: 'Urban Construction & Morning Commute Haze',
    scenarioSummary:
      'Moderate particulate buildup from arterial traffic and construction dust; afternoon valley breeze is expected to improve dispersion.',
    pm25: 68,
    pm10: 138,
    no2: 52,
    so2: 14,
    co: 1120,
    ozone: 58,
    temperatureC: 23.5,
    humidityPct: 54,
    windSpeedKmh: 9.8,
    windDirectionDeg: 250,
    aqi: 142,
    hourlyCurve: [135, 148, 156, 142, 126, 108, 96, 102, 118, 128, 134, 138],
  },
  mumbai: {
    city: 'Mumbai',
    neighbourhood: 'Bandra Kurla Complex',
    latitude: 19.0653,
    longitude: 72.8682,
    scenarioTitle: 'High-Density Urban Traffic & Coastal Humidity',
    scenarioSummary:
      'Elevated NO2 and fine particulates along major transit corridors, partially moderated by afternoon sea breeze.',
    pm25: 84,
    pm10: 152,
    no2: 78,
    so2: 19,
    co: 1540,
    ozone: 49,
    temperatureC: 27.8,
    humidityPct: 76,
    windSpeedKmh: 12.4,
    windDirectionDeg: 275,
    aqi: 178,
    hourlyCurve: [170, 184, 192, 178, 152, 132, 124, 138, 156, 168, 172, 174],
  },
  bengaluru: {
    city: 'Bengaluru',
    neighbourhood: 'Indiranagar',
    latitude: 12.9784,
    longitude: 77.6408,
    scenarioTitle: 'Changing Urban Air Quality & Peak-Hour Corridors',
    scenarioSummary:
      'Generally satisfactory background air with localized rush-hour spikes near arterial junctions and good midday mixing.',
    pm25: 34,
    pm10: 76,
    no2: 39,
    so2: 9,
    co: 780,
    ozone: 52,
    temperatureC: 24.1,
    humidityPct: 61,
    windSpeedKmh: 14.2,
    windDirectionDeg: 110,
    aqi: 82,
    hourlyCurve: [78, 88, 96, 82, 68, 58, 54, 62, 76, 84, 80, 76],
  },
};

export function createDefaultProfile(cityId: DemoCityId = 'delhi'): UserProfile {
  const city = DEMO_CITIES[cityId];
  const now = new Date().toISOString();
  return {
    id: 'default-family-profile',
    name: 'Sharma Household',
    city: city.city,
    neighbourhood: city.neighbourhood,
    latitude: city.latitude,
    longitude: city.longitude,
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
      {
        id: 'fm-1',
        name: 'Aarav',
        role: 'parent',
        ageGroup: 'adult',
        dailySchedule: 'Office commute 08:45 - 18:00 (2 days WFH)',
        commuteMode: 'car',
        outdoorSensitivity: 'standard',
        privacyPrivateProfile: false,
      },
      {
        id: 'fm-2',
        name: 'Meera',
        role: 'parent',
        ageGroup: 'adult',
        dailySchedule: 'Work from home 09:30 - 17:30',
        commuteMode: 'wfh',
        outdoorSensitivity: 'elevated',
        privacyPrivateProfile: false,
      },
      {
        id: 'fm-3',
        name: 'Rohan',
        role: 'student',
        ageGroup: 'teen',
        dailySchedule: 'College 08:00 - 15:30',
        commuteMode: 'metro_bus',
        outdoorSensitivity: 'standard',
        privacyPrivateProfile: false,
      },
      {
        id: 'fm-4',
        name: 'Ananya',
        role: 'child',
        ageGroup: 'child',
        dailySchedule: 'School 08:15 - 14:00',
        commuteMode: 'school_bus',
        outdoorSensitivity: 'elevated',
        privacyPrivateProfile: true,
      },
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
    demoScenario: cityId,
    createdAt: now,
    updatedAt: now,
  };
}

export function buildDemoEnvironmentalSnapshot(cityId: DemoCityId): EnvironmentalSnapshot {
  const c = DEMO_CITIES[cityId];
  const now = new Date();
  const category = getAqiCategory(c.aqi);

  const hourlyForecast: ForecastPoint[] = c.hourlyCurve.map((aqiVal, idx) => {
    const dt = new Date(now.getTime() + idx * 2 * 3600 * 1000);
    const ratio = aqiVal / c.aqi;
    return {
      timestamp: dt.toISOString(),
      hourLabel: dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      aqi: Math.round(aqiVal),
      pm25: Math.round(c.pm25 * ratio),
      pm10: Math.round(c.pm10 * ratio),
      no2: Math.round(c.no2 * (0.85 + 0.15 * ratio)),
      temperatureC: Number((c.temperatureC + Math.sin(idx / 2) * 3.2).toFixed(1)),
      windSpeedKmh: Number(Math.max(1.8, c.windSpeedKmh + (idx >= 4 && idx <= 7 ? 3.5 : -0.5)).toFixed(1)),
      dataOrigin: 'simulated_demo',
    };
  });

  const offsets = [
    { name: `${c.neighbourhood} Central`, dLat: 0.0, dLon: 0.0, mult: 1.0 },
    { name: `${c.city} Traffic Junction`, dLat: 0.022, dLon: 0.018, mult: 1.14 },
    { name: `${c.city} Green Belt Park`, dLat: -0.019, dLon: 0.024, mult: 0.82 },
    { name: `${c.city} Industrial Corridor`, dLat: 0.015, dLon: -0.026, mult: 1.09 },
  ];

  const nearbyStations: StationPoint[] = offsets.map((o, i) => {
    const stAqi = Math.round(c.aqi * o.mult);
    return {
      id: `demo-st-${cityId}-${i}`,
      name: o.name,
      neighbourhood: o.name,
      latitude: Number((c.latitude + o.dLat).toFixed(4)),
      longitude: Number((c.longitude + o.dLon).toFixed(4)),
      aqi: stAqi,
      pm25: Math.round(c.pm25 * o.mult),
      category: getAqiCategory(stAqi),
      dataOrigin: 'simulated_demo',
    };
  });

  return {
    location: {
      city: c.city,
      neighbourhood: c.neighbourhood,
      latitude: c.latitude,
      longitude: c.longitude,
    },
    readings: {
      aqi: c.aqi,
      aqiStandard: 'CPCB_IND',
      category,
      pm25: c.pm25,
      pm10: c.pm10,
      no2: c.no2,
      so2: c.so2,
      co: c.co,
      ozone: c.ozone,
      temperatureC: c.temperatureC,
      humidityPct: c.humidityPct,
      windSpeedKmh: c.windSpeedKmh,
      windDirectionDeg: c.windDirectionDeg,
    },
    dataOrigin: 'simulated_demo',
    dataSource: `AERIS Hackathon Demo Scenario (${c.scenarioTitle})`,
    lastUpdated: now.toISOString(),
    confidence: 'demo_simulation',
    availabilityNote:
      'Simulated demonstration data calibrated to realistic seasonal urban patterns. Switch to Live Open-Meteo Mode in the header for real-time modelled & station-informed readings.',
    interpretation: {
      headline: `${c.city} (${c.neighbourhood}): ${category} Air Quality — AQI ${c.aqi} (Simulated Demo)`,
      whatItMeans: c.scenarioSummary,
      elevatedPollutants: [
        {
          name: 'PM2.5',
          value: `${c.pm25} µg/m³`,
          whoGuideline: '15 µg/m³ (24h)',
          status: c.pm25 > 60 ? 'elevated' : c.pm25 > 25 ? 'moderate' : 'within_guideline',
        },
        {
          name: 'PM10',
          value: `${c.pm10} µg/m³`,
          whoGuideline: '45 µg/m³ (24h)',
          status: c.pm10 > 100 ? 'elevated' : c.pm10 > 50 ? 'moderate' : 'within_guideline',
        },
        {
          name: 'NO2',
          value: `${c.no2} µg/m³`,
          whoGuideline: '25 µg/m³ (24h)',
          status: c.no2 > 60 ? 'elevated' : c.no2 > 25 ? 'moderate' : 'within_guideline',
        },
      ],
      contributingFactors: [
        c.windSpeedKmh < 6
          ? `Low wind speed (${c.windSpeedKmh} km/h) limits vertical and horizontal pollutant dispersion.`
          : `Moderate wind (${c.windSpeedKmh} km/h) assists partial afternoon dispersion.`,
        c.humidityPct > 70
          ? `High relative humidity (${c.humidityPct}%) promotes hygroscopic particle growth and morning haze.`
          : `Moderate humidity (${c.humidityPct}%) reduces fog-bound smog trapping.`,
        'Urban road traffic emissions and resuspended road/construction dust.',
      ],
      immediateChanges:
        c.aqi > 200
          ? [
              'Move morning walks and cycling indoors.',
              'Keep street-facing windows sealed during peak morning/evening hours.',
              'Use N95/FFP2 masks if outdoor transit is unavoidable.',
              'Shift private car trips to metro/bus where accessible.',
            ]
          : c.aqi > 100
          ? [
              'Schedule vigorous outdoor exercise for mid-afternoon when dispersion improves.',
              'Use kitchen exhaust and avoid indoor incense/smoke.',
              'Combine errands or switch short solo car trips to public transit.',
            ]
          : [
              'Conditions are suitable for outdoor walking and cycling away from heavy traffic.',
              'Cross-ventilate rooms during midday hours.',
              'Continue low-emission commute habits to keep local exposure low.',
            ],
      officialAdvisoryNote:
        c.aqi > 300
          ? 'CPCB Severe/Very Poor Advisory: Avoid strenuous outdoor exertion; sensitive groups (children, elderly, respiratory conditions) should stay indoors.'
          : c.aqi > 200
          ? 'CPCB Poor Advisory: Reduce prolonged or heavy outdoor exertion, especially for children and sensitive individuals.'
          : 'Follow local CPCB / WHO air quality guidance; consult a healthcare professional for any persistent respiratory symptoms.',
    },
    hourlyForecast,
    nearbyStations,
  };
}
