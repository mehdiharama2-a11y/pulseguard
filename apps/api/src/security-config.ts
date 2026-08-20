const LOCAL_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];

export function allowedOrigins(environment: NodeJS.ProcessEnv = process.env): string[] {
  const configured = environment.CORS_ORIGIN?.split(',').map((item) => item.trim()).filter(Boolean) ?? [];
  const origins = configured.length ? configured : LOCAL_ORIGINS;
  const valid = origins.filter((origin) => {
    try {
      const parsed = new URL(origin);
      return ['http:', 'https:'].includes(parsed.protocol) && parsed.origin === origin;
    } catch { return false; }
  });
  if (environment.NODE_ENV === 'production' && (!configured.length || valid.length !== configured.length)) {
    throw new Error('CORS_ORIGIN must contain exact dashboard origins in production');
  }
  return valid;
}

export function jwtSecret(environment: NodeJS.ProcessEnv = process.env): string {
  const secret = environment.JWT_SECRET ?? 'pulseguard-local-development-secret-32-bytes-only';
  if (Buffer.byteLength(secret, 'utf8') < 32) throw new Error('JWT_SECRET must contain at least 32 bytes');
  if (environment.NODE_ENV === 'production' && (!environment.JWT_SECRET || secret.includes('development'))) {
    throw new Error('A non-default JWT_SECRET is required in production');
  }
  return secret;
}
