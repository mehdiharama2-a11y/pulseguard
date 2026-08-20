'use client';
import { useState } from 'react';
import { Dashboard } from '@/components/Dashboard';
import { Login } from '@/components/Login';
type User = { email: string; role: string };
export function PulseGuardApp() {
  const [session, setSession] = useState<{ token: string; user: User } | null>(null);
  if (!session) return <Login onAuthenticated={(token, user) => setSession({ token, user })}/>;
  return <Dashboard {...session} onLogout={() => setSession(null)}/>;
}
