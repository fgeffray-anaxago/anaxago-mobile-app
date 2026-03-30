// ============================================================
// Sparkline — Mini line chart for portfolio evolution
// ============================================================

import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Polyline, Defs, LinearGradient, Stop, Path, Line } from 'react-native-svg';

interface SparklineProps {
  data: { date: string; value: number }[];
  width: number;
  height: number;
  lineColor?: string;
  gridColor?: string;
}

const GRID_COLS = 6;
const GRID_ROWS = 3;

export function Sparkline({
  data,
  width,
  height,
  lineColor = '#2ECC71',
  gridColor = 'rgba(255,255,255,0.10)',
}: SparklineProps) {
  const { polylinePoints, areaPath } = useMemo(() => {
    if (data.length < 2) return { polylinePoints: '', areaPath: '' };

    const values = data.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const padding = 2;
    const chartW = width - padding * 2;
    const chartH = height - padding * 2;

    const points = data.map((d, i) => {
      const x = padding + (i / (data.length - 1)) * chartW;
      const y = padding + chartH - ((d.value - min) / range) * chartH;
      return { x, y };
    });

    const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

    const first = points[0];
    const last = points[points.length - 1];
    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    const area = `${linePath} L${last.x},${height} L${first.x},${height} Z`;

    return { polylinePoints: polyline, areaPath: area };
  }, [data, width, height]);

  // Grid lines
  const gridLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (let i = 1; i < GRID_ROWS; i++) {
      const y = (i / GRID_ROWS) * height;
      lines.push({ x1: 0, y1: y, x2: width, y2: y, key: `h${i}` });
    }
    for (let i = 1; i < GRID_COLS; i++) {
      const x = (i / GRID_COLS) * width;
      lines.push({ x1: x, y1: 0, x2: x, y2: height, key: `v${i}` });
    }
    return lines;
  }, [width, height]);

  if (data.length < 2) return <View style={{ width, height }} />;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={lineColor} stopOpacity="0.25" />
          <Stop offset="1" stopColor={lineColor} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {/* Grid */}
      {gridLines.map((l) => (
        <Line
          key={l.key}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke={gridColor}
          strokeWidth={0.5}
        />
      ))}
      {/* Area fill */}
      <Path d={areaPath} fill="url(#sparkGrad)" />
      {/* Line */}
      <Polyline
        points={polylinePoints}
        fill="none"
        stroke={lineColor}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
