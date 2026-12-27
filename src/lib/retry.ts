export type StopReason =
  | "network"
  | "timeout"
  | "server"
  | "denied"
  | "offline"
  | "ended"
  | "media"
  | "unsupported";

export function retryDelay(
  reason: StopReason,
  used: boolean,
  paused: boolean,
): number | null {
  if (used || paused) return null;
  return reason === "network" || reason === "timeout" || reason === "server"
    ? 2000
    : null;
}
