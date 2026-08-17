'use client';
import { useEffect, useState } from 'react';
import { Dashboard } from '@/components/Dashboard';
import { Login } from '@/components/Login';
type User = { email: string; role: string };
export default function Home() {
  const [session, setSession] = useState<{ token: string; user: User } | null>(null); const [ready, setReady] = useState(false);
  useEffect(() => { const token = localStorage.getItem('pulseguard-token'); const raw = localStorage.getItem('pulseguard-user'); if (token && raw) try { setSession({ token, user: JSON.parse(raw) }); } catch {} setReady(true); }, []);
  if (!ready) return null;
  if (!session) return <Login onAuthenticated={(token, user) => setSession({ token, user })}/>;
  return <Dashboard {...session} onLogout={() => { localStorage.clear(); setSession(null); }}/>;
}
