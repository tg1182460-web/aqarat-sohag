import { Pool, type QueryResultRow } from 'pg';

// تجمّع اتصال واحد يُعاد استخدامه بين الطلبات (مهم في بيئة serverless مثل Vercel).
const globalForPg = globalThis as unknown as { __aqaratPool?: Pool };

export function getPool(): Pool {
  if (!globalForPg.__aqaratPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL غير مضبوط. اضبطه في متغيرات بيئة Vercel أو في ملف .env المحلي.');
    }
    globalForPg.__aqaratPool = new Pool({
      connectionString,
      // Supabase / Neon يحتاجان SSL في الغالب؛ وpg يحترم sslmode في الرابط.
      max: 5,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalForPg.__aqaratPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<{ rows: T[]; rowCount: number }> {
  const pool = getPool();
  const result = await pool.query<T>(text, params as never[]);
  return { rows: result.rows, rowCount: result.rowCount ?? 0 };
}

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
