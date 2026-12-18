import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useInView } from "framer-motion";
import { LuArrowUp, LuExternalLink, LuGithub } from "react-icons/lu";
import { useTheme } from "../../context/ThemeContext";
import AtomicTransition from "../../components/transition/AtomicTransition";
import GitHubSnake from "./GitHubSnake";
import GitHubStats from "./GitHubStats";
import GitHubRedirect from "./GitHubRedirect";
import ArchitectureDiagram from "./ArchitectureDiagram";
import { ProjectIcon } from "./ProjectIcons";
import { PROJECTS } from "./projectsData";

// Desktop (>=1024px) or Tablet Landscape (>=768px & landscape) uses horizontal split layout.
// Mobile (<768px) or Tablet Portrait (>=768px & portrait) uses vertical stacked layout.
function useIsHorizontalLayout() {
  const [isHorizontal, setIsHorizontal] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia(
      "(min-width: 1024px), (min-width: 768px) and (orientation: landscape)"
    ).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(
      "(min-width: 1024px), (min-width: 768px) and (orientation: landscape)"
    );
    const update = () => setIsHorizontal(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isHorizontal;
}

function ProjectCard({ project, isDark, isHorizontal }) {
  const cardRef = useRef(null);
  const inView = useInView(cardRef, { once: true, margin: "-60px" });
  const [mobileMode, setMobileMode] = useState("preview");

  const surface = isDark ? "rgba(13, 18, 28, 0.88)" : "rgba(255, 255, 255, 0.94)";
  const border = isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(15, 23, 42, 0.11)";
  const innerSurface = isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(15, 23, 42, 0.03)";
  const textPrimary = isDark ? "#f8fafc" : "#0f172a";
  const textSecondary = isDark ? "rgba(226, 232, 240, 0.82)" : "rgba(30, 41, 59, 0.84)";
  const textMuted = isDark ? "rgba(148, 163, 184, 0.78)" : "rgba(71, 85, 105, 0.82)";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <motion.article
      ref={cardRef}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="relative overflow-hidden rounded-3xl p-5 sm:p-7 lg:p-8"
      style={{
        backgroundColor: surface,
        border: `1px solid ${border}`,
        boxShadow: isDark
          ? "0 24px 60px rgba(0, 0, 0, 0.5)"
          : "0 18px 45px rgba(15, 23, 42, 0.07)",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      {/* Subtle top-left accent glow */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full blur-3xl"
        style={{ background: `${project.accent}18` }}
      />

      <div
        className={
          isHorizontal
            ? "relative z-10 grid items-start gap-7"
            : "relative z-10 flex flex-col gap-5"
        }
        style={
          isHorizontal
            ? { gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.18fr)" }
            : undefined
        }
      >
        {/* LEFT COLUMN: Narrative, Metrics, Highlights, Stack, Links */}
        <div className="flex min-w-0 flex-col gap-5">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span
                  className="inline-flex h-6 items-center rounded-md px-2 text-xs font-bold"
                  style={{
                    backgroundColor: `${project.accent}1a`,
                    border: `1px solid ${project.accent}44`,
                    color: project.accent,
                  }}
                >
                  {project.number}
                </span>
                <span style={{ color: textMuted }}>/</span>
                <span style={{ color: textPrimary }}>{project.name}</span>
              </div>

              <h2
                className="mt-2.5 text-xl font-bold leading-snug tracking-tight sm:text-2xl"
                style={{
                  color: textPrimary,
                  overflowWrap: "break-word",
                  minWidth: 0,
                }}
              >
                {project.tagline}
              </h2>
            </div>

            {!isHorizontal && (
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: innerSurface,
                  border: `1px solid ${border}`,
                  color: textMuted,
                  outlineColor: project.accent,
                }}
              >
                <span>Top</span>
                <LuArrowUp size={12} />
              </button>
            )}
          </div>

          {/* 3-Column Metrics Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {project.metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl px-3 py-2.5 sm:px-4 sm:py-3"
                style={{
                  backgroundColor: innerSurface,
                  border: `1px solid ${border}`,
                }}
              >
                <div
                  className="text-lg font-extrabold tracking-tight sm:text-2xl"
                  style={{ color: textPrimary }}
                >
                  {metric.value}
                </div>
                <div
                  className="mt-0.5 text-[11px] font-medium leading-tight sm:text-xs"
                  style={{ color: textMuted }}
                >
                  {metric.label}
                </div>
              </div>
            ))}
          </div>

          {/* Engineering Highlights */}
          <div>
            <h3
              className="text-xs font-semibold sm:text-sm"
              style={{ color: textPrimary }}
            >
              Engineering Highlights
            </h3>
            <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed sm:text-sm">
              {project.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5"
                  style={{ color: textSecondary }}
                >
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: project.accent }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech Stack Pills */}
          <div>
            <div
              className="text-xs font-semibold"
              style={{ color: textMuted }}
            >
              Tech stack
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {project.stack.map((tech) => (
                <span
                  key={tech.name}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: innerSurface,
                    border: `1px solid ${border}`,
                    color: textPrimary,
                  }}
                >
                  <ProjectIcon
                    name={tech.icon}
                    color={
                      tech.icon === "expo" && !isDark ? "#0f172a" : tech.color
                    }
                    size={13}
                  />
                  <span>{tech.name}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Repository Links */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {project.links.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: `${project.accent}18`,
                  border: `1px solid ${project.accent}45`,
                  color: project.accent,
                  outlineColor: project.accent,
                }}
              >
                <LuGithub size={14} />
                <span>{link.label}</span>
                <LuExternalLink size={12} />
              </a>
            ))}
          </div>
        </div>

        {/* RIGHT / BOTTOM COLUMN: Interactive Architecture */}
        {isHorizontal ? (
          <div className="min-w-0">
            <ArchitectureDiagram
              project={project}
              orientation="horizontal"
              isDark={isDark}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Mobile & Tablet Portrait Segmented Toggle: Preview / Architecture */}
            <div className="flex justify-center">
              <div
                className="inline-flex rounded-full p-1"
                style={{
                  backgroundColor: innerSurface,
                  border: `1px solid ${border}`,
                }}
                role="tablist"
                aria-label={`${project.name} diagram view mode`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileMode === "preview"}
                  onClick={() => setMobileMode("preview")}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor:
                      mobileMode === "preview" ? project.accent : "transparent",
                    color: mobileMode === "preview" ? "#081016" : textMuted,
                    outlineColor: project.accent,
                  }}
                >
                  Preview
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileMode === "architecture"}
                  onClick={() => setMobileMode("architecture")}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor:
                      mobileMode === "architecture"
                        ? project.accent
                        : "transparent",
                    color:
                      mobileMode === "architecture" ? "#081016" : textMuted,
                    outlineColor: project.accent,
                  }}
                >
                  Architecture
                </button>
              </div>
            </div>

            <ArchitectureDiagram
              project={project}
              orientation="vertical"
              isDark={isDark}
            />

            {mobileMode === "architecture" &&
              typeof document !== "undefined" &&
              createPortal(
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-3"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(2, 6, 12, 0.9)"
                      : "rgba(15, 23, 42, 0.6)",
                    backdropFilter: "blur(8px)",
                  }}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${project.name} vertical architecture view`}
                >
                  <div className="w-full max-w-lg">
                    <ArchitectureDiagram
                      project={project}
                      orientation="vertical"
                      isDark={isDark}
                      initialExpanded
                      onCloseExpanded={() => setMobileMode("preview")}
                    />
                  </div>
                </div>,
                document.body
              )}
          </div>
        )}
      </div>
    </motion.article>
  );
}

function PageHeader({ isDark }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const teal = isDark ? "#2dd4bf" : "#0f766e";
  const text = isDark ? "#f8fafc" : "#0f172a";
  const muted = isDark ? "rgba(148, 163, 184, 0.85)" : "rgba(51, 65, 85, 0.82)";

  return (
    <div ref={ref} style={{ marginTop: "clamp(32px,5vw,52px)", marginBottom: "clamp(28px,4vw,44px)" }}>
      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
        style={{
          margin: 0,
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          fontSize: "clamp(30px,5vw,52px)",
          fontWeight: 800,
          letterSpacing: "-0.03em",
          lineHeight: 1.08,
          color: text,
        }}
      >
        Flagship{" "}
        <span
          style={{
            display: "inline-block",
            padding: "2px 14px",
            borderRadius: 12,
            backgroundColor: isDark ? "rgba(45, 212, 191, 0.1)" : "rgba(15, 118, 110, 0.08)",
            border: `1px solid ${isDark ? "rgba(45, 212, 191, 0.3)" : "rgba(15, 118, 110, 0.25)"}`,
            color: teal,
            fontSize: "0.92em",
            verticalAlign: "middle",
          }}
        >
          Systems
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.45, delay: 0.08 }}
        style={{
          margin: "12px 0 0",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          fontSize: "clamp(14px,1.4vw,16px)",
          color: muted,
          maxWidth: 580,
          lineHeight: 1.6,
        }}
      >
        Production architectures, measured performance gains, and interactive live system flows.
      </motion.p>
    </div>
  );
}

export default function ProjectsPage() {
  const { theme, colors } = useTheme();
  const isDark = theme === "dark";
  const isHorizontal = useIsHorizontalLayout();
  const bg = colors.background;
  const gridLine = isDark ? "rgba(255,255,255,0.025)" : "rgba(15,118,110,0.06)";

  return (
    <AtomicTransition>
      <div
        style={{
          minHeight: "100vh",
          background: bg,
          padding: "clamp(56px,8vw,92px) clamp(16px,4vw,64px)",
          position: "relative",
        }}
      >
        {/* Subtle blueprint grid */}
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 0,
            backgroundImage: `
              linear-gradient(${gridLine} 1px, transparent 1px),
              linear-gradient(90deg, ${gridLine} 1px, transparent 1px)
            `,
            backgroundSize: "48px 48px",
          }}
        />

        <div style={{ maxWidth: 1240, margin: "0 auto", position: "relative", zIndex: 1 }}>
          <PageHeader isDark={isDark} />

          <div className="flex flex-col gap-8 sm:gap-10">
            {PROJECTS.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isDark={isDark}
                isHorizontal={isHorizontal}
              />
            ))}
          </div>

          <div className="max-w-7xl mx-auto relative z-10 mt-10">
            <GitHubRedirect style={{ filter: isDark ? "invert(1)" : "none" }} />
          </div>

          <GitHubSnake style={{ marginLeft: 12, filter: isDark ? "invert(1)" : "none" }} />

          <div className="max-w-7xl mx-auto relative z-10" style={{ willChange: "transform" }}>
            <GitHubStats />
          </div>
        </div>
      </div>
    </AtomicTransition>
  );
}
