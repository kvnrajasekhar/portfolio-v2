import { useEffect, useMemo, useState } from "react";
import { motion as Motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";

const USERNAME = "kvnrajasekhar";
const CONTRIB_API = `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`;

function NativeActivityGraph({ isDark }) {
  const [days, setDays] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(CONTRIB_API, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data?.contributions) ? data.contributions : [];
        setDays(list.slice(-30));
        setStatus(list.length ? "ready" : "error");
      })
      .catch((err) => {
        if (err.name !== "AbortError") setStatus("error");
      });
    return () => controller.abort();
  }, []);

  const chart = useMemo(() => {
    const w = 780;
    const h = 220;
    const pad = { top: 22, right: 18, bottom: 30, left: 36 };
    const innerW = w - pad.left - pad.right;
    const innerH = h - pad.top - pad.bottom;

    if (!days.length) return null;

    const maxCount = Math.max(4, ...days.map((d) => d.count));
    const total = days.reduce((sum, d) => sum + d.count, 0);

    const points = days.map((d, i) => {
      const x = pad.left + (days.length === 1 ? innerW / 2 : (i / (days.length - 1)) * innerW);
      const y = pad.top + innerH - (d.count / maxCount) * innerH;
      return { ...d, x, y };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");

    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
      pad.top + innerH
    ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`;

    const yTicks = [0, Math.round(maxCount / 2), maxCount];

    return { w, h, pad, innerH, maxCount, total, points, linePath, areaPath, yTicks };
  }, [days]);

  const accent = isDark ? "#5cbdb9" : "#2a9e9a";
  const lineColor = isDark ? "#EB1484" : "#a20d57";
  const pointColor = isDark ? "#C29AEB" : "#6b21a8";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)";
  const labelColor = isDark ? "rgba(161,161,170,0.85)" : "rgba(71,85,105,0.85)";

  if (status === "loading") {
    return (
      <div className="flex h-[220px] items-center justify-center font-mono text-xs text-zinc-400">
        Loading 30-day contribution telemetry...
      </div>
    );
  }

  if (status === "error" || !chart) {
    return (
      <div className="flex h-[180px] flex-col items-center justify-center gap-1 font-mono text-xs text-zinc-400">
        <span>Live GitHub activity feed is currently unavailable.</span>
        <a
          href={`https://github.com/${USERNAME}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
          style={{ color: accent }}
        >
          View profile on GitHub
        </a>
      </div>
    );
  }

  const activePoint = hoveredIdx !== null ? chart.points[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
        <span style={{ color: accent }}>
          {USERNAME}&apos;s Contribution Graph (Last 30 Days)
        </span>
        <span style={{ color: labelColor }}>{chart.total} contributions</span>
      </div>

      <svg
        viewBox={`0 0 ${chart.w} ${chart.h}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="30-day GitHub contribution activity graph"
      >
        <defs>
          <linearGradient id="gh-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lineColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={lineColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal grid & Y labels */}
        {chart.yTicks.map((val) => {
          const y = chart.pad.top + chart.innerH - (val / chart.maxCount) * chart.innerH;
          return (
            <g key={val}>
              <line
                x1={chart.pad.left}
                y1={y}
                x2={chart.w - chart.pad.right}
                y2={y}
                stroke={gridColor}
                strokeDasharray="4 4"
              />
              <text
                x={chart.pad.left - 8}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill={labelColor}
                fontFamily="monospace"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Area + Line */}
        <path d={chart.areaPath} fill="url(#gh-area-grad)" />
        <path
          d={chart.linePath}
          fill="none"
          stroke={lineColor}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points + X labels */}
        {chart.points.map((p, i) => {
          const isHovered = hoveredIdx === i;
          const showXLabel = i === 0 || i === 14 || i === chart.points.length - 1;
          return (
            <g key={p.date}>
              {showXLabel && (
                <text
                  x={p.x}
                  y={chart.h - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={labelColor}
                  fontFamily="monospace"
                >
                  {p.date.slice(5)}
                </text>
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 5.5 : 3.2}
                fill={isHovered ? accent : pointColor}
                stroke={isDark ? "#000000" : "#ffffff"}
                strokeWidth="1.5"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}

        {/* Hover Tooltip */}
        {activePoint && (
          <g
            transform={`translate(${Math.min(
              chart.w - 130,
              Math.max(chart.pad.left, activePoint.x - 58)
            )}, ${Math.max(4, activePoint.y - 38)})`}
          >
            <rect
              width="116"
              height="28"
              rx="6"
              fill={isDark ? "#111827" : "#ffffff"}
              stroke={accent}
              strokeWidth="1"
            />
            <text
              x="58"
              y="18"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill={isDark ? "#f8fafc" : "#0f172a"}
              fontFamily="monospace"
            >
              {activePoint.date.slice(5)}: {activePoint.count}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

const GitHubStats = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Use 'monokai' for dark and 'default' for light to match your site's palette
  const cardTheme = isDark ? "monokai" : "default";

  // Mapping for the different summary cards
  const statsCards = [
    { id: "profile", url: `https://github-profile-summary-cards.vercel.app/api/cards/profile-details?username=${USERNAME}&theme=${cardTheme}` },
    { id: "stats", url: `https://github-profile-summary-cards.vercel.app/api/cards/stats?username=${USERNAME}&theme=${cardTheme}` },
    { id: "languages", url: `https://github-profile-summary-cards.vercel.app/api/cards/most-commit-language?username=${USERNAME}&theme=${cardTheme}` },
    { id: "time", url: `https://github-profile-summary-cards.vercel.app/api/cards/productive-time?username=${USERNAME}&theme=${cardTheme}` },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto my-12 px-4 space-y-6">
      {/* ── Section Header ── */}
      <div className="flex items-center gap-4 mb-10">
        <div className="w-12 h-[2px] bg-[#5cbdb9]" />
        <span className="font-mono text-[9px] font-black text-[#5cbdb9] tracking-[0.4em] uppercase">
          02 — System Telemetry (GitHub)
        </span>
      </div>

      {/* ── Native Live Activity Graph (Full Width) ── */}
      <Motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        className="p-6 rounded-[2rem] border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#080808]"
        style={{ contain: "paint" }}
      >
        <h3 className="font-mono text-[10px] text-zinc-400 mb-4 uppercase tracking-widest">// Activity_Graph.sys</h3>
        <div className="overflow-hidden rounded-xl border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-black p-4">
          <NativeActivityGraph isDark={isDark} />
        </div>
      </Motion.div>

      {/* ── Summary Grid (2x2 on Desktop) ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {statsCards.map((card) => (
          <Motion.div
            key={card.id}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            style={{ willChange: "transform, opacity" }}
          >
            <div style={{
              minHeight: "185px",
              width: "100%",
              aspectRatio: "495 / 195",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden"
            }}>
              <img
                src={card.url}
                loading="lazy"
                alt="GitHub Stat"
                className="w-full h-auto object-contain"
                style={{ display: "block" }}
              />
            </div>
          </Motion.div>
        ))}
      </div>
    </div>
  );
};

export default GitHubStats;
