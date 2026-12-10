// يشغّل كل ملفات db/migrations/*.sql بالترتيب عبر DATABASE_URL.
// الاستخدام:  npm run migrate
// يتطلب: DATABASE_URL في البيئة أو في ملف .env (يُقرأ يدوياً هنا، بدون مكتبات خارجية).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFile() {
  const envPath = path.join(root, '.env');
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !process.env[key]) process.env[key] = value;
  }
}
loadEnvFile();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('خطأ: DATABASE_URL غير مضبوط. اضبطه في البيئة أو في ملف .env');
  process.exit(1);
}

const dir = path.join(root, 'db', 'migrations');
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
if (files.length === 0) {
  console.log('لا توجد migrations.');
  process.exit(0);
}

const client = new pg.Client({ connectionString });
try {
  await client.connect();
  for (const file of files) {
    const sql = readFileSync(path.join(dir, file), 'utf8');
    console.log(`تشغيل ${file} ...`);
    await client.query(sql);
    console.log(`تم ${file}`);
  }
  console.log('اكتملت كل الـ migrations بنجاح.');
} catch (err) {
  console.error('فشلت الـ migration:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
