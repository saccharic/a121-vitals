export const colors = {
  i: "#a6c9ff",
  q: "#f6b994",
  phase: "#c8deab",
  amplitude: "#aec6ff",
};
export const metricLabels = { iq: "I/Q", phase: "위상", amplitude: "진폭" };
export type Metric = keyof typeof metricLabels;
export const metrics: Metric[] = ["amplitude", "iq", "phase"];
export const phaseDomain: [number, number] = [-Math.PI, Math.PI];
export const phaseTicks = [
  [-Math.PI, "−π"],
  [-Math.PI / 2, "−π/2"],
  [0, "0"],
  [Math.PI / 2, "π/2"],
  [Math.PI, "π"],
] as const;

export function formatNumber(value: number | null | undefined, decimals = 2) {
  return value == null ? "—" : value.toFixed(decimals);
}

export function iqDomain(peak: number): [number, number] {
  const level = Math.max(1, Math.ceil(peak / 100) * 100);
  return [-level, level];
}

export function amplitudeAxis(peak: number) {
  const target = Math.max(peak, 1) / 5;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step =
    magnitude * ([1, 2, 2.5, 5, 10].find((n) => n >= target / magnitude) ?? 10);
  const count = Math.ceil(Math.max(peak, 1) / step);
  return {
    domain: [0, count * step] as [number, number],
    ticks: Array.from({ length: count + 1 }, (_, i) => [i * step] as const),
  };
}
