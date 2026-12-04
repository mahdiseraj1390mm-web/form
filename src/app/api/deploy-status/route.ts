import { NextResponse } from 'next/server';
import fs from 'fs';

export const dynamic = 'force-dynamic';

const DEPLOY_STATUS_FILE = '/tmp/belhagh_deploy_status.json';
const MAX_DEPLOY_DURATION_MS = 30 * 60 * 1000; // ۳۰ دقیقه سقف ایمنی برای جلوگیری از گیر کردن اعلان

interface DeployStatusPayload {
  updating: boolean;
  startedAt?: string | null;
}

export async function GET() {
  let payload: DeployStatusPayload = { updating: false, startedAt: null };

  try {
    if (fs.existsSync(DEPLOY_STATUS_FILE)) {
      const raw = fs.readFileSync(DEPLOY_STATUS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DeployStatusPayload>;
      if (parsed && parsed.updating === true) {
        const startedMs = parsed.startedAt ? Date.parse(parsed.startedAt) : NaN;
        const isExpired = !Number.isNaN(startedMs) && Date.now() - startedMs > MAX_DEPLOY_DURATION_MS;
        if (!isExpired) {
          payload = {
            updating: true,
            startedAt: parsed.startedAt || null,
          };
        }
      }
    }
  } catch {
    // در صورت خطا در خواندن فایل وضعیت، مقدار پیش‌فرض غیرفعال برگردانده می‌شود
  }

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    },
  });
}
