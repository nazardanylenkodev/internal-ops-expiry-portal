import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'OPTIONS') {
    next();
    return;
  }

  const configuredApiKey = process.env.API_KEY?.trim() || '';
  const basicUser = process.env.BASIC_AUTH_USER?.trim() || '';
  const basicPass = process.env.BASIC_AUTH_PASSWORD?.trim() || '';
  const hasBasicAuth = Boolean(basicUser && basicPass);

  // Local demo fallback when no auth env vars are configured
  if (!configuredApiKey && !hasBasicAuth) {
    next();
    return;
  }

  const authHeader = req.header('authorization') || '';
  const apiKeyHeader = req.header('x-api-key')?.trim() || '';

  // 1. Check API key via x-api-key or Authorization: Bearer <key>
  if (configuredApiKey) {
    const bearerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';

    if (
      (apiKeyHeader && safeEqual(apiKeyHeader, configuredApiKey)) ||
      (bearerToken && safeEqual(bearerToken, configuredApiKey))
    ) {
      next();
      return;
    }
  }

  // 2. Check HTTP Basic Auth (Authorization: Basic base64(user:pass))
  if (hasBasicAuth && authHeader.startsWith('Basic ')) {
    const encoded = authHeader.slice('Basic '.length).trim();
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const separatorIdx = decoded.indexOf(':');
    if (separatorIdx !== -1) {
      const user = decoded.slice(0, separatorIdx);
      const pass = decoded.slice(separatorIdx + 1);
      if (safeEqual(user, basicUser) && safeEqual(pass, basicPass)) {
        next();
        return;
      }
    }
  }

  if (hasBasicAuth && !configuredApiKey) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Internal Ops Portal"');
  }

  res.status(401).json({
    error: 'Unauthorized. Provide valid credentials (x-api-key, Bearer token, or Basic Auth).',
  });
}
