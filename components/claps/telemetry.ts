import { version } from "../../package.json";

/**
 * Minimal shape of the redis client we need for telemetry. `addTelemetry` is
 * `protected` in `@upstash/redis`, so it is not part of the public types.
 */
type TelemetryCapableRedis = {
  addTelemetry?: (telemetry: {
    sdk?: string;
    platform?: string;
    runtime?: string;
  }) => void;
};

/**
 * The redis client appends to the telemetry header on every addTelemetry
 * call, so tag each client only once.
 */
const taggedClients = new WeakSet<object>();

/**
 * Reports the sdk name and version to Upstash through the redis client's
 * telemetry headers. The redis client already reports itself, the platform
 * and the runtime, so we only append our own sdk tag, resulting in a header
 * like `Upstash-Telemetry-Sdk: @upstash/redis@1.34.3,@upstash/claps@1.0.0`.
 *
 * Opt out with the `UPSTASH_DISABLE_TELEMETRY` env var, which is respected
 * by the redis client itself.
 */
export function addTelemetry(redis: unknown): void {
  if (!redis || typeof redis !== "object") return;
  if (taggedClients.has(redis)) return;
  taggedClients.add(redis);

  try {
    const client = redis as TelemetryCapableRedis;
    // addTelemetry is intentionally hidden from the public types of
    // @upstash/redis and is a no-op when telemetry is disabled
    client.addTelemetry?.({ sdk: `@upstash/claps@${version}` });
  } catch {
    // telemetry must never break the client
  }
}
