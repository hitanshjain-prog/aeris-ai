import { getDatabase } from '../db/database.js';
import {
  AlertItem,
  DemoCityId,
  EnvironmentalSnapshot,
  ImpactLogEntry,
  PlannerItem,
  UserProfile,
} from '../types/domain.js';
import { createDefaultProfile } from './demoData.js';
import { generatePersonalizedRoutine } from './decisionEngine.js';

export function getOrCreateProfile(): UserProfile {
  const db = getDatabase();
  const row = db
    .prepare('SELECT data FROM profiles WHERE id = ?')
    .get('default-family-profile') as { data: string } | undefined;

  if (row) {
    return JSON.parse(row.data) as UserProfile;
  }

  const def = createDefaultProfile('delhi');
  db.prepare('INSERT INTO profiles (id, data, updated_at) VALUES (?, ?, ?)').run(
    def.id,
    JSON.stringify(def),
    def.updatedAt
  );
  seedInitialCommunityAndAlerts(def.id);
  return def;
}

export function saveProfile(profile: UserProfile): UserProfile {
  const db = getDatabase();
  const updated: UserProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  db.prepare('INSERT OR REPLACE INTO profiles (id, data, updated_at) VALUES (?, ?, ?)').run(
    updated.id,
    JSON.stringify(updated),
    updated.updatedAt
  );
  return updated;
}

export function switchDemoScenario(cityId: DemoCityId | 'live'): UserProfile {
  const current = getOrCreateProfile();
  if (cityId === 'live') {
    return saveProfile({
      ...current,
      demoScenario: null,
    });
  }
  const template = createDefaultProfile(cityId);
  return saveProfile({
    ...current,
    city: template.city,
    neighbourhood: template.neighbourhood,
    latitude: template.latitude,
    longitude: template.longitude,
    demoScenario: cityId,
  });
}

export function getPlannerItems(
  profile: UserProfile,
  env: EnvironmentalSnapshot,
  forceRegenerate = false
): PlannerItem[] {
  const db = getDatabase();
  if (!forceRegenerate) {
    const rows = db
      .prepare('SELECT * FROM planner_items WHERE profile_id = ? ORDER BY time_slot ASC')
      .all(profile.id) as Array<{
      id: string;
      profile_id: string;
      time_block: PlannerItem['timeBlock'];
      time_slot: string;
      title: string;
      status: PlannerItem['status'];
      is_custom: number;
      recommendation_json: string;
    }>;

    if (rows.length > 0) {
      return rows.map((r) => ({
        id: r.id,
        profileId: r.profile_id,
        timeBlock: r.time_block,
        timeSlot: r.time_slot,
        title: r.title,
        status: r.status,
        isCustom: r.is_custom === 1,
        recommendation: JSON.parse(r.recommendation_json),
      }));
    }
  }

  db.prepare('DELETE FROM planner_items WHERE profile_id = ? AND is_custom = 0').run(profile.id);
  const generated = generatePersonalizedRoutine(profile, env);
  const insert = db.prepare(
    `INSERT INTO planner_items (id, profile_id, time_block, time_slot, title, status, is_custom, recommendation_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const now = new Date().toISOString();
  for (const item of generated) {
    insert.run(
      item.id,
      item.profileId,
      item.timeBlock,
      item.timeSlot,
      item.title,
      item.status,
      0,
      JSON.stringify(item.recommendation),
      now
    );
  }
  return getPlannerItems(profile, env, false);
}

export function updatePlannerStatus(
  profile: UserProfile,
  itemId: string,
  status: 'pending' | 'completed' | 'skipped'
): { item: PlannerItem | null; profile: UserProfile } {
  const db = getDatabase();
  const row = db
    .prepare('SELECT * FROM planner_items WHERE id = ? AND profile_id = ?')
    .get(itemId, profile.id) as
    | {
        id: string;
        profile_id: string;
        time_block: PlannerItem['timeBlock'];
        time_slot: string;
        title: string;
        status: PlannerItem['status'];
        is_custom: number;
        recommendation_json: string;
      }
    | undefined;

  if (!row) return { item: null, profile };

  db.prepare('UPDATE planner_items SET status = ? WHERE id = ?').run(status, itemId);
  const rec = JSON.parse(row.recommendation_json);

  // Adaptive AI learning from user feedback
  const adaptive = { ...profile.adaptivePreferences };
  const cat = rec.category as string;
  if (status === 'skipped') {
    adaptive.skippedCategories[cat] = (adaptive.skippedCategories[cat] || 0) + 1;
    if (row.title.toLowerCase().includes('cycl') || adaptive.skippedCategories['outdoor'] >= 2) {
      adaptive.avoidOutdoorCyclingWhenPoor = true;
    }
  } else if (status === 'completed') {
    adaptive.completedCategories[cat] = (adaptive.completedCategories[cat] || 0) + 1;
    if (cat === 'commute') {
      adaptive.preferPublicTransit = true;
    }
  }

  db.prepare(
    'INSERT INTO feedback_events (id, profile_id, event_type, category, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`fb-${Date.now()}`, profile.id, status, cat, row.title, new Date().toISOString());

  const updatedProfile = saveProfile({ ...profile, adaptivePreferences: adaptive });

  // Log into ImpactX when completed
  if (status === 'completed' && row.status !== 'completed') {
    logImpactEntry({
      profileId: profile.id,
      actionTitle: row.title,
      category: 'planner',
      co2AvoidedKg: cat === 'commute' ? 2.8 : cat === 'energy' ? 0.9 : 0.4,
      energySavedKwh: cat === 'energy' ? 1.2 : 0.3,
      sustainableTripsCount: cat === 'commute' ? 1 : 0,
      reusableSwapsCount: 0,
      methodologyNote: 'Logged from LifeSync AI planner completion using standard household/commute factors.',
    });
  }

  return {
    item: {
      id: row.id,
      profileId: row.profile_id,
      timeBlock: row.time_block,
      timeSlot: row.time_slot,
      title: row.title,
      status,
      isCustom: row.is_custom === 1,
      recommendation: rec,
    },
    profile: updatedProfile,
  };
}

export function addCustomPlannerItem(
  profileId: string,
  timeBlock: PlannerItem['timeBlock'],
  timeSlot: string,
  title: string,
  detail: string
): PlannerItem {
  const db = getDatabase();
  const id = `custom-${Date.now()}`;
  const rec = {
    id: `rec-${id}`,
    title,
    category: 'planning' as const,
    recommendedAction: detail || title,
    reason: 'Added manually to your household daily routine.',
    environmentalContext: 'Synced with your active LifeSync AI schedule.',
    expectedPracticalBenefit: 'Keeps family sustainability and exposure goals aligned.',
    estimatedImpact: 'Tracked in daily completion progress.',
    confidenceAndLimitations: 'User-defined activity.',
    alternatives: ['Adjust timing if afternoon AQI improves'],
    priority: 'medium' as const,
  };

  db.prepare(
    `INSERT INTO planner_items (id, profile_id, time_block, time_slot, title, status, is_custom, recommendation_json, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', 1, ?, ?)`
  ).run(id, profileId, timeBlock, timeSlot, title, JSON.stringify(rec), new Date().toISOString());

  return {
    id,
    profileId,
    timeBlock,
    timeSlot,
    title,
    status: 'pending',
    isCustom: true,
    recommendation: rec,
  };
}

export function logImpactEntry(
  entry: Omit<ImpactLogEntry, 'id' | 'createdAt'>
): ImpactLogEntry {
  const db = getDatabase();
  const full: ImpactLogEntry = {
    id: `imp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  db.prepare(
    `INSERT INTO impact_logs (id, profile_id, action_title, category, co2_avoided_kg, energy_saved_kwh, sustainable_trips_count, reusable_swaps_count, methodology_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    full.id,
    full.profileId,
    full.actionTitle,
    full.category,
    full.co2AvoidedKg,
    full.energySavedKwh,
    full.sustainableTripsCount,
    full.reusableSwapsCount,
    full.methodologyNote,
    full.createdAt
  );
  return full;
}

export function getImpactSummary(profileId: string) {
  const db = getDatabase();
  const rows = db
    .prepare('SELECT * FROM impact_logs WHERE profile_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(profileId) as Array<{
    id: string;
    profile_id: string;
    action_title: string;
    category: ImpactLogEntry['category'];
    co2_avoided_kg: number;
    energy_saved_kwh: number;
    sustainable_trips_count: number;
    reusable_swaps_count: number;
    methodology_note: string;
    created_at: string;
  }>;

  const entries: ImpactLogEntry[] = rows.map((r) => ({
    id: r.id,
    profileId: r.profile_id,
    actionTitle: r.action_title,
    category: r.category,
    co2AvoidedKg: r.co2_avoided_kg,
    energySavedKwh: r.energy_saved_kwh,
    sustainableTripsCount: r.sustainable_trips_count,
    reusableSwapsCount: r.reusable_swaps_count,
    methodologyNote: r.methodology_note,
    createdAt: r.created_at,
  }));

  const totals = entries.reduce(
    (acc, e) => ({
      co2AvoidedKg: Number((acc.co2AvoidedKg + e.co2AvoidedKg).toFixed(2)),
      energySavedKwh: Number((acc.energySavedKwh + e.energySavedKwh).toFixed(2)),
      sustainableTrips: acc.sustainableTrips + e.sustainableTripsCount,
      reusableSwaps: acc.reusableSwaps + e.reusableSwapsCount,
      completedActions: acc.completedActions + 1,
    }),
    { co2AvoidedKg: 0, energySavedKwh: 0, sustainableTrips: 0, reusableSwaps: 0, completedActions: 0 }
  );

  return { totals, entries };
}

function seedInitialCommunityAndAlerts(profileId: string) {
  const db = getDatabase();
  const count = db.prepare('SELECT COUNT(*) as cnt FROM community_challenges').get() as {
    cnt: number;
  };
  if (count.cnt === 0) {
    const challenges = [
      [
        'ch-transit',
        'Car-Free Transit Week',
        'Replace at least 3 solo car commutes with Metro, bus, or carpool this week.',
        'Citywide Neighbourhoods',
        184,
        500,
        342,
        1,
      ],
      [
        'ch-smokefree',
        'Smoke-Free Indoor Evenings',
        'Avoid incense, coils, and open indoor combustion for 7 evenings.',
        'Household Air Shield',
        129,
        300,
        215,
        1,
      ],
      [
        'ch-energy',
        'Peak-Hour Grid Saver',
        'Set HVAC/geysers to eco schedules during 18:00–22:00 peak load.',
        'Sustainable Homes',
        96,
        250,
        148,
        0,
      ],
    ];
    const stmt = db.prepare(
      'INSERT INTO community_challenges (id, title, description, neighbourhood_tag, participants_count, target_actions, completed_actions, joined) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const c of challenges) stmt.run(...c);
  }

  const alertCount = db
    .prepare('SELECT COUNT(*) as cnt FROM alerts WHERE profile_id = ?')
    .get(profileId) as { cnt: number };
  if (alertCount.cnt === 0) {
    const now = new Date().toISOString();
    const stmt = db.prepare(
      'INSERT INTO alerts (id, profile_id, severity, title, message, source, read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
    );
    stmt.run(
      'al-1',
      profileId,
      'critical',
      'Morning Inversion Smog Advisory',
      'Low wind speed is trapping fine particulates near ground level. Shift morning walks indoors and keep street-facing windows sealed.',
      'AERIS Safety Rules + CPCB Advisory',
      now
    );
    stmt.run(
      'al-2',
      profileId,
      'info',
      'Daily LifeSync Routine Ready',
      'Your personalised Morning-to-Night environmental plan is synced with current conditions.',
      'LifeSync AI',
      now
    );
  }
}

export function getCommunityState() {
  const db = getDatabase();
  const challenges = db.prepare('SELECT * FROM community_challenges').all() as Array<{
    id: string;
    title: string;
    description: string;
    neighbourhood_tag: string;
    participants_count: number;
    target_actions: number;
    completed_actions: number;
    joined: number;
  }>;

  return {
    privacyNotice:
      'Community Pulse uses anonymised household participation counts only. Your exact address and personal details are never shared publicly.',
    attributionNote:
      'Leaderboard rankings reflect sustainable participation actions, not direct claims about citywide AQI reductions.',
    challenges: challenges.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      neighbourhoodTag: c.neighbourhood_tag,
      participantsCount: c.participants_count,
      targetActions: c.target_actions,
      completedActions: c.completed_actions,
      joined: c.joined === 1,
    })),
    leaderboard: [
      { rank: 1, household: 'Greenwood Apt #402 (Anonymised)', points: 420, streakDays: 14 },
      { rank: 2, household: 'Your Household (Private)', points: 365, streakDays: 9 },
      { rank: 3, household: 'Sector-13 Eco Collective', points: 340, streakDays: 11 },
      { rank: 4, household: 'Banyan Lane Family', points: 295, streakDays: 7 },
    ],
  };
}

export function toggleCommunityChallenge(challengeId: string) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT * FROM community_challenges WHERE id = ?')
    .get(challengeId) as { joined: number; participants_count: number; completed_actions: number } | undefined;
  if (!row) return null;

  const nextJoined = row.joined === 1 ? 0 : 1;
  const nextCount = nextJoined === 1 ? row.participants_count + 1 : Math.max(0, row.participants_count - 1);
  const nextActions = nextJoined === 1 ? row.completed_actions + 1 : Math.max(0, row.completed_actions - 1);

  db.prepare(
    'UPDATE community_challenges SET joined = ?, participants_count = ?, completed_actions = ? WHERE id = ?'
  ).run(nextJoined, nextCount, nextActions, challengeId);
  return getCommunityState();
}

export function getAlerts(profileId: string): AlertItem[] {
  const db = getDatabase();
  const rows = db
    .prepare('SELECT * FROM alerts WHERE profile_id = ? ORDER BY created_at DESC')
    .all(profileId) as Array<{
    id: string;
    severity: AlertItem['severity'];
    title: string;
    message: string;
    source: string;
    read: number;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    severity: r.severity,
    title: r.title,
    message: r.message,
    source: r.source,
    read: r.read === 1,
    timestamp: r.created_at,
  }));
}

export function markAlertRead(profileId: string, alertId: string) {
  const db = getDatabase();
  db.prepare('UPDATE alerts SET read = 1 WHERE id = ? AND profile_id = ?').run(alertId, profileId);
  return getAlerts(profileId);
}
