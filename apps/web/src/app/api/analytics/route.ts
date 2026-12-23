import { NextResponse } from 'next/server';
import { createClient as createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import { pushLogToLoki } from '@/lib/loki-logger';

const ALLOWED_EVENTS = new Set([
  'page_view',
  'listing_view',
  'search',
  'buy_click',
  'offer_click',
  'message_click',
  'sell_step',
]);

const BOT_PATTERN = /bot|crawler|spider|slurp|headless|lighthouse|pingdom|uptime|curl|wget|python-requests/i;

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get('user-agent') || '';
    if (!userAgent || BOT_PATTERN.test(userAgent)) {
      return new NextResponse(null, { status: 204 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return new NextResponse(null, { status: 204 });
    }

    const eventType = typeof body.eventType === 'string' ? body.eventType : '';
    if (!ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    // Resolve authenticated user server-side (never trust client-supplied userId)
    let userId: string | null = null;
    try {
      const userClient = await createServerSupabaseClient();
      const { data: { user } } = await userClient.auth.getUser();
      userId = user?.id ?? null;
    } catch {
      userId = null;
    }

    const isMobile = /android|iphone|ipad|ipod|mobile/i.test(userAgent);
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId.slice(0, 64) : null;
    const path = typeof body.path === 'string' ? body.path.slice(0, 255) : null;
    const referrer = typeof body.referrer === 'string' ? body.referrer.slice(0, 255) : null;
    const listingId = typeof body.listingId === 'number' && Number.isInteger(body.listingId)
      ? body.listingId
      : null;
    const rawMetadata = body.metadata && typeof body.metadata === 'object' ? body.metadata : null;
    const metadata = rawMetadata && JSON.stringify(rawMetadata).length <= 1024 ? rawMetadata : null;

    const supabaseAdmin = await createAdminClient();
    await supabaseAdmin.from('analytics_event').insert({
      session_id: sessionId,
      user_id: userId,
      event_type: eventType,
      path,
      listing_id: listingId,
      referrer,
      device: isMobile ? 'mobile' : 'desktop',
      metadata,
    });

    pushLogToLoki('info', 'web.analytics', {
      event: eventType,
      path,
      listingId,
      device: isMobile ? 'mobile' : 'desktop',
      userId,
    });

    return new NextResponse(null, { status: 204 });
  } catch {
    // Analytics must never return a disruptive error to the browser
    return new NextResponse(null, { status: 204 });
  }
}
