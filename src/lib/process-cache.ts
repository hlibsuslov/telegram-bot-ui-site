// Next builds route handlers and pages as separate module graphs, and each gets its own copy of a module: a
// cache in a module variable is then held twice. These live on globalThis, one per server process.
export function processCache<T>(name: string, make: () => T): T {
  const all = globalThis as unknown as Record<symbol, T | undefined>;
  return (all[Symbol.for(`telegram-bot-ui.${name}`)] ??= make());
}
