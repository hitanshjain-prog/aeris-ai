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

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
  getProfile: () => request<UserProfile>('/api/profile'),
  updateProfile: (profile: Partial<UserProfile>) =>
    request<UserProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),
  switchScenario: (cityId: DemoCityId | 'live') =>
    request<{
      profile: UserProfile;
      environment: EnvironmentalSnapshot;
      planner: PlannerItem[];
    }>(`/api/profile/demo/${cityId}`, { method: 'POST' }),
  getEnvironment: () =>
    request<{ environment: EnvironmentalSnapshot; safety: SafetyEvaluation }>('/api/environment'),
  getPlanner: () =>
    request<{ items: PlannerItem[]; safety: SafetyEvaluation }>('/api/planner'),
  regeneratePlanner: () =>
    request<{ items: PlannerItem[]; safety: SafetyEvaluation }>('/api/planner/regenerate', {
      method: 'POST',
    }),
  updatePlannerStatus: (id: string, status: 'pending' | 'completed' | 'skipped') =>
    request<{ item: PlannerItem; profile: UserProfile }>(`/api/planner/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  addCustomPlanner: (payload: {
    timeBlock: TimeBlock;
    timeSlot: string;
    title: string;
    detail: string;
  }) =>
    request<PlannerItem>('/api/planner/custom', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  assessRoom: (input: RoomAssessmentInput) =>
    request<RoomRecommendation>('/api/airshield/assess', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  getEcoSwitch: () => request<{ options: EcoSwitchOption[] }>('/api/ecoswitch'),
  adoptEcoSwitch: (payload: {
    actionTitle: string;
    category: 'commute' | 'energy' | 'reusables' | 'planner' | 'airshield';
    co2AvoidedKg: number;
    energySavedKwh: number;
    sustainableTripsCount: number;
    reusableSwapsCount: number;
    methodologyNote: string;
  }) =>
    request<{ entry: unknown; summary: ImpactSummary }>('/api/ecoswitch/adopt', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  askCopilot: (question: string) =>
    request<CopilotMessage>('/api/copilot/chat', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
  getImpact: () => request<ImpactSummary>('/api/impact'),
  getCommunity: () => request<CommunityState>('/api/community'),
  toggleChallenge: (id: string) =>
    request<CommunityState>(`/api/community/${id}/toggle`, { method: 'POST' }),
  getAlerts: () => request<{ alerts: AlertItem[] }>('/api/alerts'),
  markAlertRead: (id: string) =>
    request<{ alerts: AlertItem[] }>(`/api/alerts/${id}/read`, { method: 'PATCH' }),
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
