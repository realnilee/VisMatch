// In-memory single-use bypass: allows auto-login immediately after registration
// without solving a second CAPTCHA (the user already solved one during registration).
// TTL: 60 seconds. Single-use (deleted on consume).
// Uses globalThis so the Map is shared across Server Actions and Route Handlers
// (Next.js App Router can load separate module instances for each).
const g = global as typeof globalThis & { _postRegBypassMap?: Map<string, number> };
if (!g._postRegBypassMap) g._postRegBypassMap = new Map<string, number>();
const _map = g._postRegBypassMap;

export function markPostRegBypass(email: string) {
  const exp = Date.now() + 60_000;
  _map.set(email, exp);
  setTimeout(() => _map.delete(email), 60_000);
}

export function consumePostRegBypass(email: string): boolean {
  const exp = _map.get(email);
  if (exp && exp > Date.now()) {
    _map.delete(email);
    return true;
  }
  return false;
}
