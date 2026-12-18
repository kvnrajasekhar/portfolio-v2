import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LuChevronDown,
  LuMaximize2,
  LuMinus,
  LuPlus,
  LuRotateCcw,
  LuScan,
  LuX,
} from "react-icons/lu";
import { ProjectIcon } from "./ProjectIcons";

const BOARD_H = { w: 1280, h: 660, padX: 115, padY: 64 };
const BOARD_V = { w: 740, h: 1080, padX: 105, padY: 64 };

function buildCurvePath(ax, ay, bx, by, isHorizontal) {
  if (isHorizontal) {
    const dx = Math.max(48, Math.abs(bx - ax) * 0.45);
    const c1x = ax <= bx ? ax + dx : ax - dx * 0.55;
    const c2x = ax <= bx ? bx - dx : bx + dx * 0.55;
    return {
      d: `M ${ax} ${ay} C ${c1x} ${ay}, ${c2x} ${by}, ${bx} ${by}`,
    };
  }
  const dy = Math.max(40, Math.abs(by - ay) * 0.45);
  const c1y = ay <= by ? ay + dy : ay - dy * 0.55;
  const c2y = ay <= by ? by - dy : by + dy * 0.55;
  return {
    d: `M ${ax} ${ay} C ${ax} ${c1y}, ${bx} ${c2y}, ${bx} ${by}`,
  };
}

function DiagramCanvas({
  project,
  view,
  orientation,
  isDark,
  activeNodeId,
  setActiveNodeId,
  isExpanded,
  zoom,
  viewportRef,
}) {
  const uid = useId().replace(/:/g, "");
  const isHorizontal = orientation === "horizontal";
  const board = isHorizontal ? BOARD_H : BOARD_V;

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const nodePositions = useMemo(() => {
    const map = {};
    const innerW = board.w - board.padX * 2;
    const innerH = board.h - board.padY * 2;

    view.nodes.forEach((n) => {
      const pctX = isHorizontal ? n.hx : n.vx;
      const pctY = isHorizontal ? n.hy : n.vy;
      const x = board.padX + (pctX / 100) * innerW;
      const y = board.padY + (pctY / 100) * innerH;
      map[n.id] = { ...n, x, y };
    });
    return map;
  }, [view.nodes, isHorizontal, board]);

  const connectedNodes = useMemo(() => {
    if (!activeNodeId) return null;
    const set = new Set([activeNodeId]);
    view.edges.forEach((e) => {
      if (e.from === activeNodeId) set.add(e.to);
      if (e.to === activeNodeId) set.add(e.from);
    });
    return set;
  }, [activeNodeId, view.edges]);

  const handlePointerDown = (e) => {
    if (e.target.closest("button")) return;
    const el = viewportRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.active || !viewportRef.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    viewportRef.current.scrollLeft = dragState.current.scrollLeft - dx;
    viewportRef.current.scrollTop = dragState.current.scrollTop - dy;
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
    setIsDragging(false);
  };

  const dotColor = isDark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.12)";
  const canvasBg = isDark ? "#080c12" : "#f8fafc";
  const cardBg = isDark ? "rgba(15, 23, 42, 0.94)" : "rgba(255, 255, 255, 0.96)";
  const cardBorder = isDark ? "rgba(148, 163, 184, 0.22)" : "rgba(15, 23, 42, 0.14)";
  const textPrimary = isDark ? "#f1f5f9" : "#0f172a";
  const textMuted = isDark ? "rgba(148, 163, 184, 0.85)" : "rgba(51, 65, 85, 0.82)";

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveNodeId(null);
      }}
      className="relative w-full overflow-auto select-none"
      style={{
        height: isExpanded
          ? isHorizontal
            ? "min(72vh, 660px)"
            : "min(74vh, 700px)"
          : isHorizontal
            ? 460
            : 520,
        backgroundColor: canvasBg,
        backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
        backgroundSize: "18px 18px",
        cursor: isDragging ? "grabbing" : "grab",
        touchAction: "pan-x pan-y",
      }}
    >
      {/* Scaled Logical Board Wrapper (maintains exact scroll dimensions) */}
      <div
        style={{
          width: board.w * zoom,
          height: board.h * zoom,
          position: "relative",
          margin: "0 auto",
        }}
      >
        <div
          style={{
            width: board.w,
            height: board.h,
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            position: "relative",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveNodeId(null);
          }}
        >
          {/* Subtle radial accent glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${project.accent}12, transparent 70%)`,
            }}
          />

          {/* SVG Edges + Animated Flow Pulses */}
          <svg
            viewBox={`0 0 ${board.w} ${board.h}`}
            width={board.w}
            height={board.h}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <defs>
              <filter id={`glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <marker
                id={`arrow-${uid}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill={project.accent} opacity="0.9" />
              </marker>
              <marker
                id={`arrow-dim-${uid}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 0 1.5 L 8 5 L 0 8.5 z"
                  fill={isDark ? "rgba(148,163,184,0.4)" : "rgba(100,116,139,0.4)"}
                />
              </marker>
            </defs>

            {view.edges.map((edge, idx) => {
              const a = nodePositions[edge.from];
              const b = nodePositions[edge.to];
              if (!a || !b) return null;

              const isEdgeActive =
                activeNodeId && (edge.from === activeNodeId || edge.to === activeNodeId);
              const isDimmed = Boolean(activeNodeId) && !isEdgeActive;
              const pathId = `edge-${uid}-${idx}`;
              const { d } = buildCurvePath(a.x, a.y, b.x, b.y, isHorizontal);
              const edgeColor = isEdgeActive
                ? project.accent
                : isDark
                  ? "rgba(148, 163, 184, 0.32)"
                  : "rgba(71, 85, 105, 0.32)";

              return (
                <g key={pathId} style={{ opacity: isDimmed ? 0.16 : 1 }}>
                  <path
                    id={pathId}
                    d={d}
                    fill="none"
                    stroke={edgeColor}
                    strokeWidth={isEdgeActive ? 2.6 : 1.5}
                    strokeDasharray={isEdgeActive ? "none" : "5 5"}
                    markerEnd={
                      edge.bidirectional
                        ? undefined
                        : isEdgeActive
                          ? `url(#arrow-${uid})`
                          : `url(#arrow-dim-${uid})`
                    }
                    filter={isEdgeActive ? `url(#glow-${uid})` : undefined}
                  />

                  {!prefersReducedMotion && !isDimmed && (
                    <circle
                      r={isEdgeActive ? 4.4 : 2.9}
                      fill={isEdgeActive ? project.accent : project.accentSecondary}
                      filter={`url(#glow-${uid})`}
                    >
                      <animateMotion
                        dur={`${2.2 + (idx % 4) * 0.45}s`}
                        repeatCount="indefinite"
                        begin={`${(idx * 0.28) % 2}s`}
                      >
                        <mpath href={`#${pathId}`} />
                      </animateMotion>
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Active Edge Callout Labels */}
          {activeNodeId &&
            view.edges.map((edge, idx) => {
              if (!edge.label) return null;
              if (edge.from !== activeNodeId && edge.to !== activeNodeId) return null;
              const a = nodePositions[edge.from];
              const b = nodePositions[edge.to];
              if (!a || !b) return null;

              return (
                <div
                  key={`lbl-${edge.from}-${edge.to}-${idx}`}
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md px-2.5 py-0.5 text-[11px] font-semibold tracking-tight shadow-md"
                  style={{
                    left: (a.x + b.x) / 2,
                    top: (a.y + b.y) / 2,
                    backgroundColor: isDark ? "rgba(15, 23, 42, 0.96)" : "#ffffff",
                    border: `1px solid ${project.accent}66`,
                    color: project.accent,
                    fontFamily: "system-ui, -apple-system, sans-serif",
                  }}
                >
                  {edge.label}
                </div>
              );
            })}

          {/* Node Cards */}
          {view.nodes.map((node) => {
            const pos = nodePositions[node.id];
            const isSelected = activeNodeId === node.id;
            const isConnected = connectedNodes ? connectedNodes.has(node.id) : true;

            return (
              <button
                key={node.id}
                type="button"
                onMouseEnter={() => setActiveNodeId(node.id)}
                onMouseLeave={() => setActiveNodeId(null)}
                onFocus={() => setActiveNodeId(node.id)}
                onBlur={() => setActiveNodeId(null)}
                onClick={() =>
                  setActiveNodeId((prev) => (prev === node.id ? null : node.id))
                }
                aria-pressed={isSelected}
                className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-xl px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  left: pos.x,
                  top: pos.y,
                  minWidth: 152,
                  maxWidth: 196,
                  backgroundColor: cardBg,
                  border: `1px solid ${isSelected ? project.accent : cardBorder}`,
                  boxShadow: isSelected
                    ? `0 0 0 1px ${project.accent}55, 0 10px 26px ${project.accent}2a`
                    : isDark
                      ? "0 6px 18px rgba(0,0,0,0.5)"
                      : "0 6px 18px rgba(15,23,42,0.08)",
                  opacity: isConnected ? 1 : 0.28,
                  transform: isSelected
                    ? "translate(-50%, -50%) scale(1.04)"
                    : "translate(-50%, -50%)",
                  transition:
                    "opacity 180ms ease, transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
                  outlineColor: project.accent,
                  fontFamily: "system-ui, -apple-system, sans-serif",
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                    style={{
                      backgroundColor: `${node.color}1a`,
                      border: `1px solid ${node.color}33`,
                    }}
                  >
                    <ProjectIcon name={node.icon} color={node.color} size={13} />
                  </span>
                  <span
                    className="text-xs font-semibold leading-tight"
                    style={{ color: textPrimary }}
                  >
                    {node.label}
                  </span>
                </div>
                {node.sub && (
                  <div
                    className="mt-1 text-[10.5px] leading-snug"
                    style={{ color: textMuted }}
                  >
                    {node.sub}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ArchitectureDiagram({
  project,
  orientation = "horizontal",
  isDark = true,
  initialExpanded = false,
  onCloseExpanded,
}) {
  const [selectedViewId, setSelectedViewId] = useState(
    project.architectureViews[0].id
  );
  const [activeNodeId, setActiveNodeId] = useState(null);
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoom, setZoom] = useState(() =>
    orientation === "horizontal" ? 0.78 : 0.62
  );
  const menuRef = useRef(null);
  const viewportRef = useRef(null);

  const currentView =
    project.architectureViews.find((v) => v.id === selectedViewId) ||
    project.architectureViews[0];

  const fitToViewport = () => {
    const el = viewportRef.current;
    const board = orientation === "horizontal" ? BOARD_H : BOARD_V;
    if (!el) {
      setZoom(orientation === "horizontal" ? 0.75 : 0.58);
      return;
    }
    const fitW = (el.clientWidth - 12) / board.w;
    const fitH = (el.clientHeight - 12) / board.h;
    const next = Math.max(0.45, Math.min(1.15, Number(Math.min(fitW, fitH).toFixed(2))));
    setZoom(next);
    el.scrollTo({ left: 0, top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const timer = setTimeout(fitToViewport, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orientation, selectedViewId, isExpanded]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
        onCloseExpanded?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isExpanded, onCloseExpanded]);

  const panelBg = isDark ? "rgba(11, 16, 24, 0.92)" : "#ffffff";
  const panelBorder = isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(15, 23, 42, 0.12)";
  const headerText = isDark ? "#f8fafc" : "#0f172a";
  const mutedText = isDark ? "rgba(148, 163, 184, 0.8)" : "rgba(51, 65, 85, 0.78)";
  const ctrlBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.05)";

  const renderPanel = (expandedMode) => (
    <div
      className="flex flex-col overflow-hidden rounded-2xl"
      style={{
        backgroundColor: panelBg,
        border: `1px solid ${panelBorder}`,
        boxShadow: isDark
          ? "0 20px 50px rgba(0, 0, 0, 0.55)"
          : "0 16px 40px rgba(15, 23, 42, 0.08)",
      }}
    >
      {/* Top Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4"
        style={{
          borderBottom: `1px solid ${panelBorder}`,
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor: project.accent,
              boxShadow: `0 0 8px ${project.accent}`,
            }}
          />
          <span
            className="truncate text-sm font-semibold"
            style={{ color: headerText }}
          >
            {expandedMode ? `${project.number} ${project.name}` : project.name}
          </span>
          <span
            className="hidden truncate text-xs sm:inline"
            style={{ color: mutedText }}
          >
            {currentView.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Zoom & Fit Controls */}
          <div
            className="flex items-center rounded-lg"
            style={{
              backgroundColor: ctrlBg,
              border: `1px solid ${panelBorder}`,
            }}
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.12).toFixed(2))))}
              title="Zoom out"
              aria-label="Zoom out"
              className="flex h-7 w-7 items-center justify-center rounded-l-lg focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: headerText, outlineColor: project.accent }}
            >
              <LuMinus size={12} />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset to 100%"
              aria-label="Reset zoom to 100%"
              className="px-1.5 text-[11px] font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: mutedText, outlineColor: project.accent }}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.12).toFixed(2))))}
              title="Zoom in"
              aria-label="Zoom in"
              className="flex h-7 w-7 items-center justify-center rounded-r-lg focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: headerText, outlineColor: project.accent }}
            >
              <LuPlus size={12} />
            </button>
          </div>

          <button
            type="button"
            onClick={fitToViewport}
            title="Fit architecture to view"
            aria-label="Fit architecture to view"
            className="flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: ctrlBg,
              border: `1px solid ${panelBorder}`,
              color: headerText,
              outlineColor: project.accent,
            }}
          >
            <LuScan size={12} />
            <span className="hidden sm:inline">Fit</span>
          </button>

          {/* Views Dropdown */}
          {project.architectureViews.length > 1 && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: ctrlBg,
                  border: `1px solid ${panelBorder}`,
                  color: headerText,
                  outlineColor: project.accent,
                }}
                aria-expanded={menuOpen}
              >
                <span>Views</span>
                <LuChevronDown size={13} />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 z-40 mt-1.5 w-56 rounded-xl p-1 shadow-xl"
                    style={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      border: `1px solid ${panelBorder}`,
                    }}
                  >
                    {project.architectureViews.map((v) => {
                      const active = v.id === currentView.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedViewId(v.id);
                            setActiveNodeId(null);
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium"
                          style={{
                            backgroundColor: active
                              ? `${project.accent}1f`
                              : "transparent",
                            color: active ? project.accent : headerText,
                          }}
                        >
                          <span>{v.label}</span>
                          {active && (
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: project.accent }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {activeNodeId && (
            <button
              type="button"
              onClick={() => setActiveNodeId(null)}
              title="Reset selection"
              aria-label="Reset node selection"
              className="flex h-7 w-7 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: ctrlBg,
                border: `1px solid ${panelBorder}`,
                color: mutedText,
                outlineColor: project.accent,
              }}
            >
              <LuRotateCcw size={13} />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (expandedMode) {
                setIsExpanded(false);
                onCloseExpanded?.();
              } else {
                setIsExpanded(true);
              }
            }}
            title={expandedMode ? "Close fullscreen" : "Expand architecture"}
            aria-label={expandedMode ? "Close fullscreen" : "Expand architecture"}
            className="flex h-7 w-7 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: ctrlBg,
              border: `1px solid ${panelBorder}`,
              color: headerText,
              outlineColor: project.accent,
            }}
          >
            {expandedMode ? <LuX size={14} /> : <LuMaximize2 size={13} />}
          </button>
        </div>
      </div>

      {/* Interactive Scrollable, Pannable & Zoomable Canvas */}
      <DiagramCanvas
        project={project}
        view={currentView}
        orientation={orientation}
        isDark={isDark}
        activeNodeId={activeNodeId}
        setActiveNodeId={setActiveNodeId}
        isExpanded={expandedMode}
        zoom={zoom}
        viewportRef={viewportRef}
      />

      {/* Footer Legend */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px]"
        style={{
          borderTop: `1px solid ${panelBorder}`,
          color: mutedText,
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          {currentView.layers.map((layer) => (
            <span key={layer.id} className="flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: layer.color }}
              />
              <span>{layer.name}</span>
            </span>
          ))}
        </div>
        <span className="text-[10.5px] opacity-80">
          Drag or scroll to pan · Zoom · Tap node to trace
        </span>
      </div>
    </div>
  );

  if (initialExpanded) {
    return renderPanel(true);
  }

  return (
    <>
      {renderPanel(false)}

      {isExpanded &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            style={{
              backgroundColor: isDark
                ? "rgba(2, 6, 12, 0.86)"
                : "rgba(15, 23, 42, 0.55)",
              backdropFilter: "blur(8px)",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsExpanded(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label={`${project.name} architecture diagram`}
          >
            <div className="w-full max-w-6xl">{renderPanel(true)}</div>
          </div>,
          document.body
        )}
    </>
  );
}
