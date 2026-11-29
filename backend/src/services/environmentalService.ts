import { getDatabase } from '../db/database.js';
import {
  DemoCityId,
  EnvironmentalSnapshot,
  ForecastPoint,
  StationPoint,
} from '../types/domain.js';
import { buildDemoEnvironmentalSnapshot, getAqiCategory } from './demoData.js';

const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Computes an approximate India CPCB AQI sub-index from PM2.5 (µg/m³).
 */
export function calculateCpcbAqiFromPm25(pm25: number): number {
  const breakpoints = [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
  ];
  const clamped = Math.max(0, Math.min(500, pm25));
  for (const bp of breakpoints) {
    if (clamped <= bp.cHigh) {
      return Math.round(
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (clamped - bp.cLow) + bp.iLow
      );
    }
  }
  return 500;
}

export async function getEnvironmentalSnapshot(params: {
  city: string;
  neighbourhood: string;
  latitude: number;
  longitude: number;
  demoScenario?: DemoCityId | null;
}): Promise<EnvironmentalSnapshot> {
  if (params.demoScenario) {
    return buildDemoEnvironmentalSnapshot(params.demoScenario);
  }

  const cacheKey = `openmeteo:${params.latitude.toFixed(2)}:${params.longitude.toFixed(2)}`;
  const db = getDatabase();
  const cached = db
    .prepare('SELECT payload_json, fetched_at FROM env_cache WHERE cache_key = ?')
    .get(cacheKey) as { payload_json: string; fetched_at: number } | undefined;

  if (cached && Date.now() - cached.fetched_at < CACHE_TTL_MS) {
    const parsed = JSON.parse(cached.payload_json) as EnvironmentalSnapshot;
    parsed.location.city = params.city;
    parsed.location.neighbourhood = params.neighbourhood;
    return parsed;
  }

  try {
    const aqUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${params.latitude}` +
      `&longitude=${params.longitude}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi` +
      `&hourly=pm10,pm2_5,nitrogen_dioxide,us_aqi&forecast_days=1&timezone=auto`;

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${params.latitude}` +
      `&longitude=${params.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m` +
      `&hourly=temperature_2m,wind_speed_10m&forecast_days=1&timezone=auto`;

    const [aqRes, wRes] = await Promise.all([
      fetch(aqUrl, { signal: AbortSignal.timeout(6000) }),
      fetch(weatherUrl, { signal: AbortSignal.timeout(6000) }),
    ]);

    if (!aqRes.ok || !wRes.ok) {
      throw new Error(`Open-Meteo HTTP error: AQ=${aqRes.status} W=${wRes.status}`);
    }

    const aqData = (await aqRes.json()) as {
      current?: {
        pm2_5?: number;
        pm10?: number;
        nitrogen_dioxide?: number;
        sulphur_dioxide?: number;
        carbon_monoxide?: number;
        ozone?: number;
        us_aqi?: number;
      };
      hourly?: {
        time?: string[];
        pm2_5?: number[];
        pm10?: number[];
        nitrogen_dioxide?: number[];
        us_aqi?: number[];
      };
    };

    const wData = (await wRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        wind_speed_10m?: number;
        wind_direction_10m?: number;
      };
      hourly?: {
        temperature_2m?: number[];
        wind_speed_10m?: number[];
      };
    };

    const pm25 = Number((aqData.current?.pm2_5 ?? 35).toFixed(1));
    const pm10 = Number((aqData.current?.pm10 ?? 65).toFixed(1));
    const no2 = Number((aqData.current?.nitrogen_dioxide ?? 28).toFixed(1));
    const so2 = Number((aqData.current?.sulphur_dioxide ?? 10).toFixed(1));
    const co = Number((aqData.current?.carbon_monoxide ?? 550).toFixed(0));
    const ozone = Number((aqData.current?.ozone ?? 42).toFixed(1));
    const temp = Number((wData.current?.temperature_2m ?? 24).toFixed(1));
    const humidity = Number((wData.current?.relative_humidity_2m ?? 60).toFixed(0));
    const windSpeed = Number((wData.current?.wind_speed_10m ?? 8).toFixed(1));
    const windDir = Number((wData.current?.wind_direction_10m ?? 270).toFixed(0));

    const cpcbAqi = calculateCpcbAqiFromPm25(pm25);
    const category = getAqiCategory(cpcbAqi);

    const times = aqData.hourly?.time ?? [];
    const hourlyForecast: ForecastPoint[] = [];
    for (let i = 0; i < Math.min(24, times.length); i += 2) {
      const hPm25 = aqData.hourly?.pm2_5?.[i] ?? pm25;
      const hPm10 = aqData.hourly?.pm10?.[i] ?? pm10;
      const hNo2 = aqData.hourly?.nitrogen_dioxide?.[i] ?? no2;
      const hTemp = wData.hourly?.temperature_2m?.[i] ?? temp;
      const hWind = wData.hourly?.wind_speed_10m?.[i] ?? windSpeed;
      const dt = new Date(times[i]);
      hourlyForecast.push({
        timestamp: times[i],
        hourLabel: dt.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
        aqi: calculateCpcbAqiFromPm25(hPm25),
        pm25: Number(hPm25.toFixed(1)),
        pm10: Number(hPm10.toFixed(1)),
        no2: Number(hNo2.toFixed(1)),
        temperatureC: Number(hTemp.toFixed(1)),
        windSpeedKmh: Number(hWind.toFixed(1)),
        dataOrigin: 'modelled_forecast',
      });
    }

    const nearbyStations: StationPoint[] = [
      {
        id: 'live-center',
        name: `${params.neighbourhood} (Open-Meteo Grid)`,
        neighbourhood: params.neighbourhood,
        latitude: params.latitude,
        longitude: params.longitude,
        aqi: cpcbAqi,
        pm25,
        category,
        dataOrigin: 'modelled_forecast',
      },
    ];

    const snapshot: EnvironmentalSnapshot = {
      location: {
        city: params.city,
        neighbourhood: params.neighbourhood,
        latitude: params.latitude,
        longitude: params.longitude,
      },
      readings: {
        aqi: cpcbAqi,
        aqiStandard: 'CPCB_IND',
        category,
        pm25,
        pm10,
        no2,
        so2,
        co,
        ozone,
        temperatureC: temp,
        humidityPct: humidity,
        windSpeedKmh: windSpeed,
        windDirectionDeg: windDir,
      },
      dataOrigin: 'modelled_forecast',
      dataSource: 'Open-Meteo Air Quality & Weather API (CAMS/ECMWF Modelled)',
      lastUpdated: new Date().toISOString(),
      confidence: 'high',
      availabilityNote:
        'Live modelled atmospheric data from Open-Meteo. Local street-level hotspots may vary from 11 km grid averages.',
      interpretation: {
        headline: `${params.city} (${params.neighbourhood}): ${category} Air Quality — AQI ${cpcbAqi}`,
        whatItMeans:
          cpcbAqi > 200
            ? `Fine particulate matter (PM2.5 at ${pm25} µg/m³) is significantly above WHO 24-hour guidelines, increasing respiratory irritation risk.`
            : cpcbAqi > 100
              ? `Moderate urban particulate load (PM2.5 at ${pm25} µg/m³). Sensitive individuals should moderate prolonged outdoor exertion.`
              : `Air quality is currently ${category.toLowerCase()} with PM2.5 at ${pm25} µg/m³ and wind at ${windSpeed} km/h aiding dispersion.`,
        elevatedPollutants: [
          {
            name: 'PM2.5',
            value: `${pm25} µg/m³`,
            whoGuideline: '15 µg/m³ (24h)',
            status: pm25 > 60 ? 'elevated' : pm25 > 25 ? 'moderate' : 'within_guideline',
          },
          {
            name: 'PM10',
            value: `${pm10} µg/m³`,
            whoGuideline: '45 µg/m³ (24h)',
            status: pm10 > 100 ? 'elevated' : pm10 > 50 ? 'moderate' : 'within_guideline',
          },
          {
            name: 'NO2',
            value: `${no2} µg/m³`,
            whoGuideline: '25 µg/m³ (24h)',
            status: no2 > 60 ? 'elevated' : no2 > 25 ? 'moderate' : 'within_guideline',
          },
        ],
        contributingFactors: [
          windSpeed < 6
            ? `Calm winds (${windSpeed} km/h) reduce vertical mixing and trap surface emissions.`
            : `Wind speed (${windSpeed} km/h) supports steady atmospheric dispersion.`,
          `Ambient temperature ${temp}°C and ${humidity}% relative humidity.`,
        ],
        immediateChanges:
          cpcbAqi > 200
            ? [
                'Shift outdoor exercise indoors.',
                'Close street-facing windows and run HEPA filtration if available.',
                'Use N95 mask for outdoor commutes.',
              ]
            : [
                'Prefer public transit or combined errands for longer trips.',
                'Ventilate rooms during lowest-traffic midday hours.',
              ],
        officialAdvisoryNote:
          'Calculated on the India CPCB AQI scale from Open-Meteo modelled concentrations. Consult official CPCB CAAQMS stations for regulatory compliance.',
      },
      hourlyForecast,
      nearbyStations,
    };

    db.prepare(
      'INSERT OR REPLACE INTO env_cache (cache_key, payload_json, fetched_at) VALUES (?, ?, ?)'
    ).run(cacheKey, JSON.stringify(snapshot), Date.now());

    return snapshot;
  } catch (err) {
    // Graceful fallback: return clearly labelled simulated baseline when external API is unreachable
    const fallback = buildDemoEnvironmentalSnapshot('pune');
    fallback.location = {
      city: params.city,
      neighbourhood: params.neighbourhood,
      latitude: params.latitude,
      longitude: params.longitude,
    };
    fallback.dataOrigin = 'simulated_demo';
    fallback.confidence = 'demo_simulation';
    fallback.dataSource = 'Fallback Baseline (Open-Meteo Unreachable)';
    fallback.availabilityNote = `Live API unavailable (${err instanceof Error ? err.message : 'network error'}). Displaying clearly labelled fallback baseline instead of fabricating live readings.`;
    return fallback;
  }
}
