import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { initDatabase } from '../src/db/database.ts';
import { buildDemoEnvironmentalSnapshot, createDefaultProfile } from '../src/services/demoData.ts';
import {
  generateCopilotReply,
  generateEcoSwitchOptions,
  generatePersonalizedRoutine,
  generateRoomAssessment,
} from '../src/services/decisionEngine.ts';
import { calculateCpcbAqiFromPm25 } from '../src/services/environmentalService.ts';
import {
  getOrCreateProfile,
  getPlannerItems,
  getImpactSummary,
  switchDemoScenario,
  updatePlannerStatus,
} from '../src/services/profileService.ts';
import { evaluateDeterministicSafety } from '../src/services/safetyRules.ts';

describe('AERIS AI Backend Core Suite', () => {
  before(() => {
    initDatabase(':memory:');
  });

  it('computes CPCB AQI accurately from PM2.5 breakpoints', () => {
    assert.equal(calculateCpcbAqiFromPm25(15), 25);
    assert.equal(calculateCpcbAqiFromPm25(60), 100);
    assert.equal(calculateCpcbAqiFromPm25(250), 400);
  });

  it('enforces deterministic safety rules during severe winter smog (Delhi demo)', () => {
    const delhiEnv = buildDemoEnvironmentalSnapshot('delhi');
    const safety = evaluateDeterministicSafety(delhiEnv);
    assert.equal(safety.severityTier, 'critical');
    assert.equal(safety.allowOutdoorExercise, false);
    assert.equal(safety.allowNaturalVentilation, false);
    assert.equal(safety.requireMaskAdvisory, true);

    const profile = createDefaultProfile('delhi');
    const routine = generatePersonalizedRoutine(profile, delhiEnv);
    assert.equal(routine.length, 5);
    const morningOutdoor = routine.find((r) => r.timeBlock === 'morning' && r.recommendation.category === 'outdoor');
    assert.ok(morningOutdoor);
    assert.match(morningOutdoor.recommendation.recommendedAction.toLowerCase(), /indoor|skip/);
  });

  it('allows outdoor activity under Bengaluru satisfactory conditions', () => {
    const blrEnv = buildDemoEnvironmentalSnapshot('bengaluru');
    const safety = evaluateDeterministicSafety(blrEnv);
    assert.equal(safety.severityTier, 'normal');
    assert.equal(safety.allowOutdoorExercise, true);
  });

  it('learns from skipped/completed planner actions and updates ImpactX in SQLite', () => {
    const profile = getOrCreateProfile();
    const env = buildDemoEnvironmentalSnapshot('delhi');
    const items = getPlannerItems(profile, env, true);
    assert.ok(items.length >= 5);

    const commuteItem = items.find((i) => i.recommendation.category === 'commute')!;
    const completedRes = updatePlannerStatus(profile, commuteItem.id, 'completed');
    assert.equal(completedRes.item?.status, 'completed');
    assert.equal(completedRes.profile.adaptivePreferences.preferPublicTransit, true);

    const impact = getImpactSummary(profile.id);
    assert.ok(impact.totals.co2AvoidedKg > 0);
    assert.ok(impact.totals.completedActions >= 1);
  });

  it('generates AirShield room assessment with sensor disclaimer and no ozone advice', () => {
    const profile = createDefaultProfile('delhi');
    const env = buildDemoEnvironmentalSnapshot('delhi');
    const assessment = generateRoomAssessment(
      {
        roomType: 'kitchen',
        hasWindow: true,
        windowFacesTraffic: true,
        hasExhaustFan: false,
        hasHepaPurifier: false,
        cookingFuel: 'lpg',
        recentDustOrDampness: true,
        occupantsCount: 3,
      },
      env,
      profile
    );
    assert.equal(assessment.estimatedRiskLevel, 'high');
    assert.equal(assessment.ventilationAdvice.shouldOpenWindows, false);
    assert.match(assessment.estimationDisclaimer, /cannot measure actual indoor air quality/i);
  });

  it('calculates transparent EcoSwitch alternatives and pauses cycling when AQI is severe', () => {
    const profile = createDefaultProfile('delhi');
    const delhiEnv = buildDemoEnvironmentalSnapshot('delhi');
    const options = generateEcoSwitchOptions(profile, delhiEnv);
    const cycleOpt = options.find((o) => o.id === 'eco-walk-cycle')!;
    assert.equal(cycleOpt.suitableNow, false);
    assert.ok(cycleOpt.emissionFactorSource.length > 5);
  });

  it('switches demo scenarios and responds contextually in AERIS Copilot fallback', async () => {
    const mumbaiProfile = switchDemoScenario('mumbai');
    assert.equal(mumbaiProfile.city, 'Mumbai');
    assert.equal(mumbaiProfile.demoScenario, 'mumbai');

    const mumbaiEnv = buildDemoEnvironmentalSnapshot('mumbai');
    const reply = await generateCopilotReply('Should I open my windows right now?', mumbaiProfile, mumbaiEnv, []);
    assert.equal(reply.role, 'assistant');
    assert.match(reply.content, /Mumbai|Bandra/i);
    assert.ok((reply.dataCitations?.length ?? 0) > 0);
  });
});
