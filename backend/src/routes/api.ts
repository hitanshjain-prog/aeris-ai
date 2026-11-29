import { Router } from 'express';
import { z } from 'zod';
import {
  generateCopilotReply,
  generateEcoSwitchOptions,
  generateRoomAssessment,
} from '../services/decisionEngine.js';
import { getEnvironmentalSnapshot } from '../services/environmentalService.js';
import {
  addCustomPlannerItem,
  getAlerts,
  getCommunityState,
  getImpactSummary,
  getOrCreateProfile,
  getPlannerItems,
  logImpactEntry,
  markAlertRead,
  saveProfile,
  switchDemoScenario,
  toggleCommunityChallenge,
  updatePlannerStatus,
} from '../services/profileService.js';
import { evaluateDeterministicSafety } from '../services/safetyRules.js';
import { DemoCityId } from '../types/domain.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'aeris-ai-backend', timestamp: new Date().toISOString() });
});

apiRouter.get('/profile', (_req, res) => {
  const profile = getOrCreateProfile();
  res.json(profile);
});

apiRouter.put('/profile', (req, res) => {
  const current = getOrCreateProfile();
  const updated = saveProfile({
    ...current,
    ...req.body,
    id: current.id,
    createdAt: current.createdAt,
  });
  res.json(updated);
});

apiRouter.post('/profile/demo/:cityId', async (req, res) => {
  const cityId = req.params.cityId as DemoCityId | 'live';
  if (!['delhi', 'pune', 'mumbai', 'bengaluru', 'live'].includes(cityId)) {
    res.status(400).json({ error: 'Invalid cityId. Use delhi, pune, mumbai, bengaluru, or live.' });
    return;
  }
  const profile = switchDemoScenario(cityId);
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const planner = getPlannerItems(profile, env, true);
  res.json({ profile, environment: env, planner });
});

apiRouter.get('/environment', async (_req, res) => {
  const profile = getOrCreateProfile();
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const safety = evaluateDeterministicSafety(env);
  res.json({ environment: env, safety });
});

apiRouter.get('/planner', async (_req, res) => {
  const profile = getOrCreateProfile();
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const items = getPlannerItems(profile, env, false);
  res.json({ items, safety: evaluateDeterministicSafety(env) });
});

apiRouter.post('/planner/regenerate', async (_req, res) => {
  const profile = getOrCreateProfile();
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const items = getPlannerItems(profile, env, true);
  res.json({ items, safety: evaluateDeterministicSafety(env) });
});

const StatusSchema = z.object({
  status: z.enum(['pending', 'completed', 'skipped']),
});

apiRouter.patch('/planner/:id/status', (req, res) => {
  const parsed = StatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const profile = getOrCreateProfile();
  const result = updatePlannerStatus(profile, req.params.id, parsed.data.status);
  if (!result.item) {
    res.status(404).json({ error: 'Planner item not found' });
    return;
  }
  res.json(result);
});

const CustomPlannerSchema = z.object({
  timeBlock: z.enum(['morning', 'afternoon', 'evening', 'night']),
  timeSlot: z.string().min(2),
  title: z.string().min(2),
  detail: z.string().optional().default(''),
});

apiRouter.post('/planner/custom', (req, res) => {
  const parsed = CustomPlannerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid custom activity payload' });
    return;
  }
  const profile = getOrCreateProfile();
  const item = addCustomPlannerItem(
    profile.id,
    parsed.data.timeBlock,
    parsed.data.timeSlot,
    parsed.data.title,
    parsed.data.detail
  );
  res.status(201).json(item);
});

const RoomAssessSchema = z.object({
  roomType: z.enum(['bedroom', 'living_room', 'kitchen', 'study_room', 'childrens_room']),
  hasWindow: z.boolean(),
  windowFacesTraffic: z.boolean(),
  hasExhaustFan: z.boolean(),
  hasHepaPurifier: z.boolean(),
  cookingFuel: z.enum(['lpg', 'induction', 'mixed']).optional(),
  recentDustOrDampness: z.boolean(),
  occupantsCount: z.number().int().min(1).max(20),
});

apiRouter.post('/airshield/assess', async (req, res) => {
  const parsed = RoomAssessSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid room assessment input' });
    return;
  }
  const profile = getOrCreateProfile();
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const assessment = generateRoomAssessment(parsed.data, env, profile);
  res.json(assessment);
});

apiRouter.get('/ecoswitch', async (_req, res) => {
  const profile = getOrCreateProfile();
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const options = generateEcoSwitchOptions(profile, env);
  res.json({ options });
});

const AdoptEcoSchema = z.object({
  actionTitle: z.string().min(2),
  category: z.enum(['commute', 'energy', 'reusables', 'planner', 'airshield']),
  co2AvoidedKg: z.number().min(0),
  energySavedKwh: z.number().min(0),
  sustainableTripsCount: z.number().int().min(0).default(0),
  reusableSwapsCount: z.number().int().min(0).default(0),
  methodologyNote: z.string().min(3),
});

apiRouter.post('/ecoswitch/adopt', (req, res) => {
  const parsed = AdoptEcoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid EcoSwitch adopt payload' });
    return;
  }
  const profile = getOrCreateProfile();
  const entry = logImpactEntry({ profileId: profile.id, ...parsed.data });
  const summary = getImpactSummary(profile.id);
  res.status(201).json({ entry, summary });
});

const CopilotChatSchema = z.object({
  question: z.string().min(2).max(1000),
});

apiRouter.post('/copilot/chat', async (req, res) => {
  const parsed = CopilotChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Question must be 2–1000 characters.' });
    return;
  }
  const profile = getOrCreateProfile();
  const env = await getEnvironmentalSnapshot({
    city: profile.city,
    neighbourhood: profile.neighbourhood,
    latitude: profile.latitude,
    longitude: profile.longitude,
    demoScenario: profile.demoScenario,
  });
  const planner = getPlannerItems(profile, env, false);
  const reply = await generateCopilotReply(parsed.data.question, profile, env, planner);
  res.json(reply);
});

apiRouter.get('/impact', (_req, res) => {
  const profile = getOrCreateProfile();
  res.json(getImpactSummary(profile.id));
});

apiRouter.get('/community', (_req, res) => {
  getOrCreateProfile();
  res.json(getCommunityState());
});

apiRouter.post('/community/:id/toggle', (req, res) => {
  const updated = toggleCommunityChallenge(req.params.id);
  if (!updated) {
    res.status(404).json({ error: 'Challenge not found' });
    return;
  }
  res.json(updated);
});

apiRouter.get('/alerts', (_req, res) => {
  const profile = getOrCreateProfile();
  res.json({ alerts: getAlerts(profile.id) });
});

apiRouter.patch('/alerts/:id/read', (req, res) => {
  const profile = getOrCreateProfile();
  res.json({ alerts: markAlertRead(profile.id, req.params.id) });
});
