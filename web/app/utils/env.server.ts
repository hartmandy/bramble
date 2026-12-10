/** Read env at runtime (dynamic key — not inlined by Vite at build time). */
export function env(name: string): string | undefined {
  const runtimeEnv =
    typeof globalThis !== "undefined" && "process" in globalThis
      ? (globalThis as typeof globalThis & { process?: NodeJS.Process }).process
          ?.env
      : undefined;

  const value = runtimeEnv?.[name] ?? process.env[name];
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function requireEnv(name: string): string {
  const value = env(name);
  if (!value) {
    throw new Error(`Missing required environment variable "${name}".`);
  }
  return value;
}
