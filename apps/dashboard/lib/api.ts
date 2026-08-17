import type { DashboardMetrics, LiveEvent } from '@pulseguard/shared-types';
const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
export async function login(organizationSlug: string, email: string, password: string) {
  const response = await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ organizationSlug, email, password }) });
  if (!response.ok) throw new Error('Invalid organization, email, or password');
  return response.json() as Promise<{ accessToken: string; user: { email: string; role: string } }>;
}
async function authorized<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!response.ok) throw new Error(`API error ${response.status}`); return response.json();
}
export const getEvents = (token: string) => authorized<LiveEvent[]>('/api/events?limit=100', token);
export const getMetrics = (token: string) => authorized<DashboardMetrics>('/api/metrics', token);
export function formatLatency(value: number) { return value >= 1000 ? `${(value / 1000).toFixed(2)}s` : `${Math.round(value)}ms`; }
