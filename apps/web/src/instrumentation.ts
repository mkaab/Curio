import type { Instrumentation } from 'next';
import { pushLogToLoki } from '@/lib/loki-logger';

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  const error = err as Error & { digest?: string };
  pushLogToLoki('error', 'next.request_error', {
    ts: new Date().toISOString(),
    message: error?.message || String(err),
    digest: error?.digest || null,
    stack: error?.stack?.slice(0, 1200) || null,
    path: request.path,
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    routerKind: context.routerKind,
  });
};
