import { useLayoutEffect, useRef, useState } from "react";

type Range = readonly [number, number];

export function usePlotSize() {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 300, height: 241 });

  useLayoutEffect(() => {
    const plot = ref.current!;
    function measure() {
      const width = Math.max(220, plot.clientWidth);
      const height = Math.max(130, plot.clientHeight);
      setSize((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height },
      );
    }
    const observer = new ResizeObserver(measure);
    observer.observe(plot);
    measure();
    return () => observer.disconnect();
  }, []);

  return { ref, ...size };
}

export function chartLayout(
  width: number,
  height: number,
  domainX: Range,
  domainY: Range,
  margins: { left?: number; top?: number; right?: number } = {},
) {
  const left = margins.left ?? 45;
  const right = width - (margins.right ?? 16);
  const top = margins.top ?? 22;
  const bottom = height - 37;

  return {
    left,
    right,
    top,
    bottom,
    x: (value: number) =>
      left +
      ((value - domainX[0]) / (domainX[1] - domainX[0])) * (right - left),
    y: (value: number) =>
      bottom -
      ((value - domainY[0]) / (domainY[1] - domainY[0])) * (bottom - top),
  };
}

export type ChartLayout = ReturnType<typeof chartLayout>;

export function PlotAxes({
  chart: { left, right, top, bottom, x, y },
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  formatX = String,
}: {
  chart: ChartLayout;
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yLabel: string;
  formatX?: (value: number) => string;
}) {
  return (
    <>
      {yTicks.map((value) => (
        <g key={value}>
          <line
            x1={left}
            y1={y(value)}
            x2={right}
            y2={y(value)}
            className="grid"
          />
          <text
            x={left - 7}
            y={y(value) + 3.5}
            textAnchor="end"
            className="tick"
          >
            {String(value).replace("-", "−")}
          </text>
        </g>
      ))}
      {xTicks.map((value) => (
        <g key={value}>
          <line
            x1={x(value)}
            y1={top}
            x2={x(value)}
            y2={bottom}
            className="grid"
          />
          <text
            x={x(value)}
            y={bottom + 16}
            textAnchor="middle"
            className="tick"
          >
            {formatX(value)}
          </text>
        </g>
      ))}
      <path
        d={`M${left} ${top}V${bottom}H${right}`}
        fill="none"
        className="axis"
      />
      <text x={left} y={top - 8} className="axis-label">
        {yLabel}
      </text>
      <text
        x={(left + right) / 2}
        y={bottom + 33}
        textAnchor="middle"
        className="axis-label"
      >
        {xLabel}
      </text>
    </>
  );
}
