import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

export function constantTimeEqual(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a, 'utf8').digest();
  const hashB = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(hashA, hashB);
}

export function isValidCronRequest(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret || cronSecret.length < 16) return false;
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return false;
  return constantTimeEqual(token, cronSecret);
}

export function isValidWebhookSecret(candidate: string | null | undefined): boolean {
  const configuredSecret = process.env.SHEETS_WEBHOOK_SECRET?.trim();
  if (!configuredSecret || configuredSecret.length < 16) return false;
  if (!candidate || !candidate.trim()) return false;
  return constantTimeEqual(candidate.trim(), configuredSecret);
}
