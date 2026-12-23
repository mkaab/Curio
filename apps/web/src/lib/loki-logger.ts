export type LogLevel = 'info' | 'warn' | 'error';

/**
 * Lightweight, fail-safe Grafana Cloud Loki HTTP log pusher.
 * No-op if LOKI_URL, LOKI_USER, or LOKI_API_KEY are not set.
 * Never throws or blocks caller flows.
 */
export function pushLogToLoki(
  level: LogLevel,
  scope: string,
  payload: Record<string, unknown>
): void {
  const url = process.env.LOKI_URL;
  const user = process.env.LOKI_USER;
  const apiKey = process.env.LOKI_API_KEY;

  if (!url || !user || !apiKey) return;

  const endpoint = url.endsWith('/loki/api/v1/push')
    ? url
    : `${url.replace(/\/$/, '')}/loki/api/v1/push`;

  const tsNano = `${Date.now()}000000`;
  const auth = Buffer.from(`${user}:${apiKey}`).toString('base64');

  const body = JSON.stringify({
    streams: [
      {
        stream: {
          app: 'curio-web',
          env: process.env.NODE_ENV || 'production',
          level,
          scope,
        },
        values: [[tsNano, JSON.stringify(payload)]],
      },
    ],
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body,
    signal: controller.signal,
  })
    .then(async (res) => {
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        console.error(`[loki] push failed (${res.status}): ${text.slice(0, 200)}`);
      }
    })
    .catch((err) => {
      console.error(`[loki] network error: ${err instanceof Error ? err.message : String(err)}`);
    })
    .finally(() => clearTimeout(timeout));
}
