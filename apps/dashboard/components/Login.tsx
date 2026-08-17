'use client';
import { FormEvent, useState } from 'react';
import { Activity, ArrowRight, ShieldCheck } from 'lucide-react';
import { login } from '@/lib/api';
export function Login({ onAuthenticated }: { onAuthenticated: (token: string, user: { email: string; role: string }) => void }) {
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(''); const data = new FormData(event.currentTarget);
    try { const result = await login(String(data.get('organization')), String(data.get('email')), String(data.get('password'))); localStorage.setItem('pulseguard-token', result.accessToken); localStorage.setItem('pulseguard-user', JSON.stringify(result.user)); onAuthenticated(result.accessToken, result.user); }
    catch (e) { setError(e instanceof Error ? e.message : 'Sign in failed'); } finally { setLoading(false); }
  }
  return <main className="login-shell"><section className="login-story"><div className="brand"><span className="brand-mark"><Activity size={22}/></span>PulseGuard</div><div><p className="eyebrow">REAL-TIME EVENT INTELLIGENCE</p><h1>See the signal.<br/><em>Protect the pulse.</em></h1><p className="lede">Operational awareness across every service, tenant, and event—without the noise.</p></div><div className="trust"><ShieldCheck size={18}/><span>Tenant-isolated · End-to-end encrypted · Auditable</span></div></section><section className="login-panel"><form onSubmit={submit}><div><p className="eyebrow">OPERATIONS CONSOLE</p><h2>Welcome back</h2><p>Use the seeded demo workspace to explore PulseGuard.</p></div><label>Organization<input name="organization" defaultValue="demo" required/></label><label>Email<input name="email" type="email" defaultValue="admin@pulseguard.dev" required/></label><label>Password<input name="password" type="password" defaultValue="PulseGuard123!" required/></label>{error && <p className="form-error">{error}</p>}<button disabled={loading}>{loading ? 'Authenticating…' : 'Enter dashboard'}<ArrowRight size={17}/></button><small>Demo credentials are synthetic and safe to publish.</small></form></section></main>;
}
