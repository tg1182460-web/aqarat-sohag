import { query } from './db';

/** هل عند المكتب اشتراك نشط ساري الآن؟ */
export async function hasActiveSubscription(officeId: number): Promise<boolean> {
  const { rows } = await query<{ c: string }>(
    `SELECT COUNT(*)::text AS c FROM subscriptions
     WHERE office_id = $1 AND status = 'active' AND ends_at IS NOT NULL AND ends_at > NOW()`,
    [officeId],
  );
  return Number(rows[0]?.c || 0) > 0;
}

export type OfficeRow = {
  id: number; name: string; phone: string; phone_verified: boolean;
  used_free_trial: boolean; verification_code_expires_at: string | null;
};

export async function getOfficeById(id: number): Promise<OfficeRow | null> {
  const { rows } = await query<OfficeRow>(
    'SELECT id, name, phone, phone_verified, used_free_trial, verification_code_expires_at FROM offices WHERE id = $1',
    [id],
  );
  return rows[0] || null;
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}
