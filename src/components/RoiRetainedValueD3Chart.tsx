import { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TrendingUp } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  CurrencyCode,
  convertFromInr,
  formatCompactAxisValue,
  formatCurrencyFromInr,
} from '../utils/currency';

export type RoiProjectionModel = 'aggressive' | 'conservative';

interface RetainedInvestmentPoint {
  year: number;
  label: string;
  aggressiveConverted: number;
  conservativeConverted: number;
  aggressiveInr: number;
  conservativeInr: number;
}

interface RoiRetainedValueD3ChartProps {
  projectionModel: RoiProjectionModel;
  totalAnnualSavingsInr: number;
  retentionPct: number;
  attritionPct: number;
  currency: CurrencyCode;
  isDark: boolean;
  title: string;
  subtitle: string;
  year5Label: string;
  yearPrefix: string;
  crossHint: string;
  aggressiveLabel: string;
  conservativeLabel: string;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 216;
const MARGIN = { top: 18, right: 20, bottom: 30, left: 72 };

// Annual cumulative retained-value curve weights from Year 0 to Year 5
// Aggressive front-loads hiring velocity (Y1–Y2); Conservative compounds retention equity strongly in Y3–Y5
const AGGRESSIVE_CURVE_FACTORS = [0, 1.18, 2.42, 3.68, 4.94, 6.2];
const CONSERVATIVE_CURVE_FACTORS = [0, 0.88, 1.96, 3.24, 4.74, 6.46];

function formatAxisCompact(val: number, currency: CurrencyCode): string {
  return formatCompactAxisValue(val, currency);
}

export function RoiRetainedValueD3Chart({
  projectionModel,
  totalAnnualSavingsInr,
  retentionPct,
  attritionPct,
  currency,
  isDark,
  title,
  subtitle,
  year5Label,
  yearPrefix,
  crossHint,
  aggressiveLabel,
  conservativeLabel,
}: RoiRetainedValueD3ChartProps) {
  const prefersReducedMotion = useReducedMotion();
  const gradientId = `d3-retained-area-${useId().replace(/:/g, '')}`;
  const activeLineRef = useRef<SVGPathElement | null>(null);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const series = useMemo<RetainedInvestmentPoint[]>(() => {
    const retentionBoost = 0.84 + ((retentionPct - 60) / 38) * 0.36;
    const churnProtectionFactor = 0.92 + (attritionPct / 100) * 0.45;
    const baseAnnualRetainedInr = totalAnnualSavingsInr * retentionBoost * churnProtectionFactor;

    return Array.from({ length: 6 }, (_, year) => {
      // Aggressive leads slightly in Y1–Y2; Conservative pulls ahead on compounding tenure in Y4–Y5
      const aggressiveInr = Math.round(
        baseAnnualRetainedInr * AGGRESSIVE_CURVE_FACTORS[year] * (projectionModel === 'aggressive' ? 1.04 : 0.97)
      );
      const conservativeInr = Math.round(
        baseAnnualRetainedInr *
          CONSERVATIVE_CURVE_FACTORS[year] *
          (0.95 + (retentionPct - 75) * 0.005) *
          (projectionModel === 'conservative' ? 1.06 : 0.99)
      );

      return {
        year,
        label: year === 0 ? `${yearPrefix} 0` : `${yearPrefix} ${year}`,
        aggressiveConverted: convertFromInr(aggressiveInr, currency),
        conservativeConverted: convertFromInr(conservativeInr, currency),
        aggressiveInr,
        conservativeInr,
      };
    });
  }, [totalAnnualSavingsInr, retentionPct, attritionPct, projectionModel, currency, yearPrefix]);

  const {
    xScale,
    yScale,
    yTicks,
    activeLinePath,
    activeAreaPath,
    compareLinePath,
    year5ActiveInr,
  } = useMemo(() => {
    const maxVal =
      d3.max(series, (d) => Math.max(d.aggressiveConverted, d.conservativeConverted)) ?? 1;

    const x = d3
      .scaleLinear()
      .domain([0, 5])
      .range([MARGIN.left, CHART_WIDTH - MARGIN.right]);

    const y = d3
      .scaleLinear()
      .domain([0, maxVal * 1.12])
      .nice()
      .range([CHART_HEIGHT - MARGIN.bottom, MARGIN.top]);

    const getSelectedVal = (d: RetainedInvestmentPoint) =>
      projectionModel === 'aggressive' ? d.aggressiveConverted : d.conservativeConverted;
    const getCompareVal = (d: RetainedInvestmentPoint) =>
      projectionModel === 'aggressive' ? d.conservativeConverted : d.aggressiveConverted;

    const activeLineGen = d3
      .line<RetainedInvestmentPoint>()
      .x((d) => x(d.year))
      .y((d) => y(getSelectedVal(d)))
      .curve(d3.curveMonotoneX);

    const activeAreaGen = d3
      .area<RetainedInvestmentPoint>()
      .x((d) => x(d.year))
      .y0(y(0))
      .y1((d) => y(getSelectedVal(d)))
      .curve(d3.curveMonotoneX);

    const compareLineGen = d3
      .line<RetainedInvestmentPoint>()
      .x((d) => x(d.year))
      .y((d) => y(getCompareVal(d)))
      .curve(d3.curveMonotoneX);

    const terminalPoint = series[series.length - 1];
    const year5Active =
      projectionModel === 'aggressive'
        ? terminalPoint.aggressiveInr
        : terminalPoint.conservativeInr;

    return {
      xScale: x,
      yScale: y,
      yTicks: y.ticks(4),
      activeLinePath: activeLineGen(series) ?? '',
      activeAreaPath: activeAreaGen(series) ?? '',
      compareLinePath: compareLineGen(series) ?? '',
      year5ActiveInr: year5Active,
    };
  }, [series, projectionModel]);

  // Smooth D3 stroke-draw transition whenever model/variables update
  useEffect(() => {
    const pathEl = activeLineRef.current;
    if (!pathEl || prefersReducedMotion) return;

    const totalLength = pathEl.getTotalLength();
    if (!totalLength || !Number.isFinite(totalLength)) return;

    d3.select(pathEl)
      .interrupt()
      .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(480)
      .ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0)
      .on('end', () => {
        d3.select(pathEl).attr('stroke-dasharray', null).attr('stroke-dashoffset', null);
      });
  }, [activeLinePath, prefersReducedMotion]);

  const activeColor =
    projectionModel === 'aggressive'
      ? isDark
        ? '#F2B766'
        : '#9A5B13'
      : isDark
        ? '#5BD68D'
        : '#1E6B43';
  const compareColor = isDark ? '#9CA3AF' : '#64748B';
  const gridColor = isDark ? '#2A2E35' : '#E3E2DC';
  const tickColor = isDark ? '#B4BCC8' : '#525866';

  const activePoint = hoveredYear !== null ? series[hoveredYear] : series[series.length - 1];
  const activeSelectedInr =
    projectionModel === 'aggressive' ? activePoint.aggressiveInr : activePoint.conservativeInr;
  const activeCompareInr =
    projectionModel === 'aggressive' ? activePoint.conservativeInr : activePoint.aggressiveInr;

  const activeModelTitle = projectionModel === 'aggressive' ? aggressiveLabel : conservativeLabel;
  const compareModelTitle = projectionModel === 'aggressive' ? conservativeLabel : aggressiveLabel;

  const handleSvgPointerMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * CHART_WIDTH;
    const rawYear = xScale.invert(svgX);
    const nearest = Math.max(0, Math.min(5, Math.round(rawYear)));
    setHoveredYear(nearest);
  };

  return (
    <div className="rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#111418] p-4 space-y-3">
      {/* Header & Year-5 KPI */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] inline-flex items-center gap-1.5">
            <TrendingUp
              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
              aria-hidden="true"
            />
            <span>{title}</span>
          </div>
          <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-0.5">{subtitle}</p>
        </div>

        <div className="text-end shrink-0">
          <div className="text-[10px] font-medium text-[#525866] dark:text-[#A8AFB9]">
            {year5Label} ({activeModelTitle})
          </div>
          <div
            dir="ltr"
            className="font-mono text-base font-bold tabular-nums"
            style={{ color: activeColor }}
          >
            {formatCurrencyFromInr(year5ActiveInr, currency)}
          </div>
        </div>
      </div>

      {/* D3 Interactive SVG Canvas */}
      <div dir="ltr" className="relative w-full">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={`${title} — ${activeModelTitle}`}
          onMouseMove={handleSvgPointerMove}
          onMouseLeave={() => setHoveredYear(null)}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={activeColor} stopOpacity={0.28} />
              <stop offset="100%" stopColor={activeColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines & Y-Axis Ticks */}
          {yTicks.map((tickVal) => {
            const yPos = yScale(tickVal);
            return (
              <g key={tickVal}>
                <line
                  x1={MARGIN.left}
                  x2={CHART_WIDTH - MARGIN.right}
                  y1={yPos}
                  y2={yPos}
                  stroke={gridColor}
                  strokeDasharray={tickVal === 0 ? undefined : '3 3'}
                />
                <text
                  x={MARGIN.left - 8}
                  y={yPos + 3.5}
                  textAnchor="end"
                  fill={tickColor}
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatAxisCompact(tickVal, currency)}
                </text>
              </g>
            );
          })}

          {/* X-Axis Baseline & Year Labels (0 to 5) */}
          {series.map((pt) => {
            const xPos = xScale(pt.year);
            const isHovered = hoveredYear === pt.year;
            return (
              <g key={pt.year}>
                <line
                  x1={xPos}
                  x2={xPos}
                  y1={CHART_HEIGHT - MARGIN.bottom}
                  y2={CHART_HEIGHT - MARGIN.bottom + 4}
                  stroke={gridColor}
                />
                <text
                  x={xPos}
                  y={CHART_HEIGHT - 8}
                  textAnchor="middle"
                  fill={isHovered ? activeColor : tickColor}
                  fontWeight={isHovered ? 700 : 500}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}

          {/* Area under Selected Model Curve */}
          <path d={activeAreaPath} fill={`url(#${gradientId})`} />

          {/* Alternate Model Dashed Reference Line */}
          <path
            d={compareLinePath}
            fill="none"
            stroke={compareColor}
            strokeWidth={1.75}
            strokeDasharray="5 4"
            opacity={0.75}
          />

          {/* Selected Model Primary D3 Curve */}
          <path
            ref={activeLineRef}
            d={activeLinePath}
            fill="none"
            stroke={activeColor}
            strokeWidth={2.75}
            strokeLinecap="round"
          />

          {/* Hover Vertical Guide & Points */}
          {hoveredYear !== null && (
            <line
              x1={xScale(hoveredYear)}
              x2={xScale(hoveredYear)}
              y1={MARGIN.top}
              y2={CHART_HEIGHT - MARGIN.bottom}
              stroke={activeColor}
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.65}
            />
          )}

          {/* Data Nodes along Active & Comparison Curves */}
          {series.map((pt) => {
            const cx = xScale(pt.year);
            const selectedVal =
              projectionModel === 'aggressive' ? pt.aggressiveConverted : pt.conservativeConverted;
            const compareVal =
              projectionModel === 'aggressive' ? pt.conservativeConverted : pt.aggressiveConverted;
            const isFocused = (hoveredYear ?? 5) === pt.year;

            return (
              <g key={`nodes-${pt.year}`}>
                <circle
                  cx={cx}
                  cy={yScale(compareVal)}
                  r={isFocused ? 3.5 : 2}
                  fill={compareColor}
                  opacity={isFocused ? 0.9 : 0.45}
                />
                <circle
                  cx={cx}
                  cy={yScale(selectedVal)}
                  r={isFocused ? 5 : 3}
                  fill={isDark ? '#111418' : '#FAF9F5'}
                  stroke={activeColor}
                  strokeWidth={isFocused ? 2.5 : 2}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Year Crosshair Readout + Legend */}
      <div className="pt-2 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#121417] dark:text-[#F7F7F4]">
            <span
              className="w-3 h-0.5 rounded-full"
              style={{ backgroundColor: activeColor }}
              aria-hidden="true"
            />
            <span>{activeModelTitle}:</span>
            <span dir="ltr" className="font-mono tabular-nums" style={{ color: activeColor }}>
              {activePoint.label} · {formatCurrencyFromInr(activeSelectedInr, currency)}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 text-[#525866] dark:text-[#A8AFB9]">
            <span
              className="w-3 border-t-2 border-dashed"
              style={{ borderColor: compareColor }}
              aria-hidden="true"
            />
            <span>{compareModelTitle}:</span>
            <span dir="ltr" className="font-mono tabular-nums">
              {formatCurrencyFromInr(activeCompareInr, currency)}
            </span>
          </span>
        </div>

        <span className="text-[10px] text-[#6B7280] dark:text-[#8E95A2]">{crossHint}</span>
      </div>
    </div>
  );
}
