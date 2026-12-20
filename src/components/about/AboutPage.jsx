import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import { AboutFooterContext } from "../../context/AboutFooterContext";
import { SiGithub, SiLeetcode } from "react-icons/si";
import { FaMedium } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import AtomicTransition from "../transition/AtomicTransition";
import { ABOUT_SECTIONS } from "./aboutData";
import { aboutScrollState, descriptionOpacity, drumDelta } from "./aboutMotion";
import StylizedR3D from "./StylizedR3D";
import AboutCardDrum from "./AboutCardDrum";
import "./about.css";

const CARD_ICONS = {
  medium: (
    <FaMedium
      className="h-5 w-6 shrink-0 sm:h-[22px] sm:w-7"
      style={{ color: "var(--about-ink)", opacity: 0.92 }}
      aria-hidden="true"
    />
  ),
  leetcode: (
    <SiLeetcode
      className="h-5 w-5 shrink-0 sm:h-[22px] sm:w-[22px]"
      style={{ color: "#FFA116" }}
      aria-hidden="true"
    />
  ),
  github: (
    <SiGithub
      className="h-5 w-5 shrink-0 sm:h-[22px] sm:w-[22px]"
      style={{ color: "var(--about-ink)", opacity: 0.9 }}
      aria-hidden="true"
    />
  ),
  google: (
    <FcGoogle
      className="h-5 w-5 shrink-0 sm:h-[22px] sm:w-[22px]"
      aria-hidden="true"
    />
  ),
};

const MotionDiv = motion.div;

const DUST_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 11) % 96}%`,
  top: `${(i * 53 + 7) % 94}%`,
  size: (i % 3) + 1.5,
  delay: `${(i % 7) * 1.4}s`,
}));

function DustField({ isDark }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {DUST_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="about-dust-layer absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
            backgroundColor: isDark
              ? "rgba(255, 255, 255, 0.42)"
              : "rgba(10, 18, 18, 0.2)",
          }}
        />
      ))}
    </div>
  );
}

/**
 * Scroll-driven optical edge band:
 * - Central ~70% of the scroll viewport: full contrast, crisp text.
 * - Top/bottom ~14% bands: progressive fade + RGB chromatic edge aberration,
 *   even when scroll velocity is zero.
 * - Active scroll velocity adds subtle damped inertia skew.
 */
function OpticalRevealBand({
  children,
  containerRef,
  scrollSkew,
  reducedMotion,
  className = "",
  chromaticText = false,
}) {
  const itemRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: itemRef,
    container: containerRef,
    offset: ["start end", "end start"],
  });

  const opacity = useTransform(
    scrollYProgress,
    [0, 0.14, 0.24, 0.76, 0.86, 1],
    reducedMotion ? [1, 1, 1, 1, 1, 1] : [0.08, 0.45, 1, 1, 0.45, 0.08]
  );

  const scale = useTransform(scrollYProgress, [0, 0.24, 0.76, 1], reducedMotion ? [1, 1, 1, 1] : [0.9, 1, 1, 0.9]);
  const chromaticOffset = useTransform(
    scrollYProgress,
    [0, 0.14, 0.24, 0.76, 0.86, 1],
    reducedMotion ? [0, 0, 0, 0, 0, 0] : [4.2, 2.2, 0, 0, 2.2, 4.2]
  );

  const textShadow = useTransform(chromaticOffset, (px) => {
    if (!chromaticText || px < 0.15) return "none";
    const s = px.toFixed(2);
    return `${s}px 0 0 rgba(92, 189, 185, 0.9), ${-s}px 0 0 rgba(247, 160, 120, 0.9)`;
  });

  return (
    <MotionDiv
      ref={itemRef}
      style={{
        position: "relative",
        opacity,
        scale,
        skewY: reducedMotion ? 0 : scrollSkew,
        textShadow: chromaticText ? textShadow : undefined,
      }}
      className={`optical-band-item ${className}`}
    >
      {children}
    </MotionDiv>
  );
}

function RollingSection({ section, index, count, progress, reducedMotion, activeIndex, hoveredIndex, onOpen }) {
  const phase = useTransform(progress, value => -drumDelta(index, value * (count - 1), count));
  const opacity = useTransform(phase, descriptionOpacity);
  const active = index === (hoveredIndex ?? activeIndex);
  return (
    <MotionDiv className="about-rolling-section" aria-hidden={!active}
      style={{ opacity: reducedMotion || hoveredIndex !== null ? (active ? 1 : 0) : opacity, pointerEvents: active ? "auto" : "none" }}>
      <div className="about-mono about-roll-category">{section.category}</div>
      <h1 className="about-display about-roll-title">{section.title}</h1>
      <p className="about-roll-summary">{section.summary}</p>
      <button type="button" tabIndex={active ? 0 : -1} onClick={() => onOpen(section.slug)}
        className="about-focusable glass-prism-card about-open-button">Open section</button>
    </MotionDiv>
  );
}

function SectionDetailOverlay({
  section,
  isDark,
  reducedMotion,
  onClose,
  onSelectSection,
}) {
  const scrollContainerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);
  const rafRef = useRef(null);

  const { scrollY } = useScroll({ container: scrollContainerRef });
  const scrollVelocity = useVelocity(scrollY);
  const rawSkew = useTransform(scrollVelocity, [-1800, 0, 1800], [-2.2, 0, 2.2]);
  const scrollSkew = useSpring(rawSkew, { stiffness: 180, damping: 24 });

  // Reset scroll to top and focus back control whenever the active section opens/changes
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = 0;
      targetScrollRef.current = 0;
      currentScrollRef.current = 0;
    }
    closeButtonRef.current?.focus();
  }, [section.slug]);

  // Escape key returns cleanly to the 3D glass card carousel
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Tab") {
        const controls = scrollContainerRef.current?.querySelectorAll('button, a[href]');
        if (!controls?.length) return;
        const first = controls[0]; const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Damped smooth-scroll inertia inside the detail view (disabled under reduced motion)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || reducedMotion) return undefined;

    const tick = () => {
      const diff = targetScrollRef.current - currentScrollRef.current;
      if (Math.abs(diff) > 0.35) {
        currentScrollRef.current += diff * 0.14;
        el.scrollTop = currentScrollRef.current;
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentScrollRef.current = targetScrollRef.current;
        el.scrollTop = currentScrollRef.current;
        rafRef.current = null;
      }
    };

    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      if (rafRef.current === null) {
        currentScrollRef.current = el.scrollTop;
        targetScrollRef.current = el.scrollTop;
      }
      targetScrollRef.current = Math.min(
        maxScroll,
        Math.max(0, targetScrollRef.current + e.deltaY * 0.95)
      );
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const onNativeScroll = () => {
      if (rafRef.current === null) {
        currentScrollRef.current = el.scrollTop;
        targetScrollRef.current = el.scrollTop;
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onNativeScroll, { passive: true });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onNativeScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion, section.slug]);

  const currentIdx = ABOUT_SECTIONS.findIndex((s) => s.slug === section.slug);
  const nextSection = ABOUT_SECTIONS[(currentIdx + 1) % ABOUT_SECTIONS.length];
  const CardTitle = section.cardGroups ? "h4" : "h3";

  return (
    <MotionDiv
      layoutRoot
      role="dialog"
      aria-modal="true"
      aria-label={`${section.title} section details`}
      data-theme={isDark ? "dark" : "light"}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="about-root fixed inset-0 z-[1100]"
      style={{
        position: "fixed",
        backgroundColor: "transparent",
        color: "var(--about-ink)",
      }}
    >
      {/* Fixed full-bleed section image zooming in on entry and zooming out on exit */}
      <MotionDiv
        layoutId={reducedMotion ? undefined : `about-image-${section.slug}`}
        initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <img
          src={section.image}
          alt=""
          className="h-full w-full object-cover"

        />

      </MotionDiv>

      <MotionDiv className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.65 }}
        style={{ background: "var(--about-vignette)" }} />
      <DustField isDark={isDark} />

      {/* Scrollable section content layer */}
      <MotionDiv
        initial={reducedMotion ? false : { opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : 24 }}
        transition={{ duration: reducedMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
        ref={scrollContainerRef}
        className="relative z-10 h-full w-full overflow-y-auto overflow-x-clip"
        style={{ position: "relative" }}
      >
        <div className="about-detail-inner">
          {/* First screen: Back link + Landscape Glass Card + Stylized 3D Glass "R" + Overview peek */}
          <div className="about-detail-intro">
            <div className="flex items-center justify-between gap-4">
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                className="about-focusable about-mono inline-flex items-center gap-2 rounded-full border border-transparent px-3 py-1.5 text-xs transition-colors hover:border-[var(--about-glass-border)]"
                style={{ color: "var(--about-ink-soft)" }}
              >
                <span aria-hidden="true">&lt;</span>
                <span>Back to About</span>
              </button>

              <span
                className="about-mono hidden text-[11px] sm:inline"
                style={{ color: "var(--about-ink-muted)" }}
              >
                ESC to return
              </span>
            </div>

            {/* Center hero row: Landscape Prismatic Glass Card + Stylized 3D Glass "R" */}
            <div className="about-detail-hero">
              <MotionDiv
                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, scale: 0.86, y: 24 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.88, y: 18 }
                }
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="glass-prism-card about-detail-card"
              >
                <div className="about-detail-card-content">

                  <div
                    className="about-mono flex items-center justify-between text-xs"
                    style={{ color: "var(--about-ink-muted)" }}
                  >
                    {!/^\d{2}$/.test(section.year) && <span>{section.year}</span>}
                    <img src={section.image} alt={section.imageAlt} className="about-detail-image" />
                  </div>

                  <p
                    className="about-mono text-[11px] sm:text-xs"
                    style={{ color: "var(--about-ink-muted)" }}
                  >
                    {section.eyebrow}
                  </p>

                  <h1 className="about-display about-detail-title">
                    {section.title}
                  </h1>

                  <p
                    className="text-sm leading-relaxed sm:text-base lg:text-lg"
                    style={{ color: "var(--about-ink-soft)" }}
                  >
                    {section.headline}
                  </p>

                  <div
                    className="about-detail-meta"
                    style={{ borderColor: "var(--about-glass-border)" }}
                  >
                    {section.meta.map((m) => (
                      <div key={m.label}>
                        <div
                          className="about-mono text-[10px]"
                          style={{ color: "var(--about-ink-muted)" }}
                        >
                          {m.label}
                        </div>
                        <div className="mt-0.5 text-sm font-medium">{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </MotionDiv>

              <MotionDiv
                initial={reducedMotion ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.82 }}
                transition={{ duration: 0.6, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="about-detail-monogram"
              >
                <StylizedR3D
                  isDark={isDark}
                  reducedMotion={reducedMotion}
                  className="about-detail-r"
                />
              </MotionDiv>
            </div>

            {/* Bottom edge overview peek */}
            <div
              className="about-detail-overview-cue"
              style={{ borderColor: "var(--about-glass-border)" }}
            >
              <span
                className="about-mono text-xs"
                style={{ color: "var(--about-ink-soft)" }}
              >
                Overview: scroll
              </span>
            </div>
          </div>

          {/* Scrolled Section Overview & Concise Transparent Glass Cards */}
          <section className="pt-12 md:pt-20">
            <OpticalRevealBand
              containerRef={scrollContainerRef}
              scrollSkew={scrollSkew}
              reducedMotion={reducedMotion}
              chromaticText
              className="mb-8 max-w-3xl md:mb-10"
            >
              <h2 className="about-display text-2xl font-medium tracking-tight sm:text-3xl">
                {section.overviewTitle}
              </h2>
              <p
                className="mt-3 text-sm leading-relaxed sm:text-base lg:text-lg"
                style={{ color: "var(--about-ink-soft)" }}
              >
                {section.overviewLead}
              </p>
            </OpticalRevealBand>

            <div className="space-y-12 md:space-y-16">
              {(section.cardGroups ?? [{ cardIndexes: section.cards.map(card => card.index) }]).map((group) => (
              <div key={group.title ?? section.slug}>
                {group.title && (
                  <h3 className="about-display mb-6 border-t pt-5 text-xl font-medium sm:text-2xl"
                    style={{ borderColor: "var(--about-glass-border)", color: "var(--about-ink)" }}>
                    {group.title}
                  </h3>
                )}
                <div className={`grid grid-cols-1 gap-4 sm:gap-5 ${!section.cardGroups || group.cardIndexes.length > 1 ? "md:grid-cols-2" : ""}`}>
              {section.cards.filter(card => group.cardIndexes.includes(card.index)).map((card) => (
                <OpticalRevealBand
                  key={`${section.slug}-${card.index}-${card.title}`}
                  containerRef={scrollContainerRef}
                  scrollSkew={scrollSkew}
                  reducedMotion={reducedMotion}
                  chromaticText
                >
                  <article className="glass-prism-card glass-prism-interactive flex h-full flex-col justify-between p-5 sm:p-6">
                    <div className="relative z-10">
                      <div
                        className="about-mono flex items-center justify-between gap-3 text-[11px]"
                        style={{ color: "var(--about-ink-muted)" }}
                      >
                        <span>{card.tag}</span>
                        {card.icons?.length > 0 && (
                          <span className="flex shrink-0 items-center gap-2.5">
                            {card.icons.map((iconKey) => (
                              <span key={iconKey} className="inline-flex items-center">
                                {CARD_ICONS[iconKey]}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>

                      <CardTitle className="about-display mt-3 text-base font-medium tracking-snug sm:text-xl">
                        {card.title}
                      </CardTitle>

                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{ color: "var(--about-ink-soft)" }}
                      >
                        {card.description}
                      </p>
                    </div>

                    {(card.href || card.to) && (
                      <div
                        className="relative z-10 mt-5 flex flex-wrap items-center gap-4 border-t pt-4"
                        style={{ borderColor: "var(--about-glass-border)" }}
                      >
                        {card.to ? (
                          <Link
                            to={card.to}
                            className="about-focusable about-mono inline-flex items-center gap-2 text-xs transition-opacity hover:opacity-80"
                            style={{ color: "var(--about-accent)" }}
                          >
                            <span>{card.linkLabel}</span>
                          </Link>
                        ) : (
                          <a
                            href={card.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="about-focusable about-mono inline-flex items-center gap-2 text-xs transition-opacity hover:opacity-80"
                            style={{ color: "var(--about-accent)" }}
                          >
                            <span>{card.linkLabel}</span>
                          </a>
                        )}

                        {card.secondaryHref && (
                          <a
                            href={card.secondaryHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="about-focusable about-mono inline-flex items-center gap-2 text-xs transition-opacity hover:opacity-80"
                            style={{ color: "var(--about-ink-soft)" }}
                          >
                            <span>{card.secondaryLabel}</span>
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                </OpticalRevealBand>
              ))}
                </div>
              </div>
              ))}
            </div>
          </section>

          {/* Next section & return footer */}
          <OpticalRevealBand
            containerRef={scrollContainerRef}
            scrollSkew={scrollSkew}
            reducedMotion={reducedMotion}
            chromaticText
            className="mt-14 md:mt-16"
          >
            <div
              className="flex flex-col justify-between gap-6 border-t pt-8 sm:flex-row sm:items-end"
              style={{ borderColor: "var(--about-glass-border)" }}
            >
              <div>
                <div
                  className="about-mono text-xs"
                  style={{ color: "var(--about-ink-muted)" }}
                >
                  Next Section
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSection(nextSection.slug)}
                  className="about-focusable about-display mt-2 text-left text-2xl font-medium tracking-tight transition-opacity hover:opacity-75 sm:text-3xl"
                >
                  {nextSection.title}
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="about-focusable glass-prism-card glass-prism-interactive about-mono inline-flex w-fit items-center gap-2 px-5 py-2.5 text-xs"
              >
                <span aria-hidden="true">&lt;</span>
                <span>Back to About</span>
              </button>
            </div>
          </OpticalRevealBand>
        </div>
      </MotionDiv>
    </MotionDiv>
  );
}

export default function AboutPage() {
  const { showFooter, setShowFooter } = useContext(AboutFooterContext);
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [searchParams, setSearchParams] = useSearchParams();

  const stageRef = useRef(null);
  const leaderRef = useRef(null);
  const readoutRef = useRef(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const cardBoundsRef = useRef(new Map());
  const [cardSource, setCardSource] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedSlug = searchParams.get("section");
  const selectedSection = useMemo(
    () => ABOUT_SECTIONS.find((s) => s.slug === selectedSlug) || null,
    [selectedSlug]
  );

  const scrollYProgress = useMotionValue(0);

  const smoothProgress = useSpring(
    scrollYProgress,
    prefersReducedMotion
      ? { stiffness: 600, damping: 60 }
      : { stiffness: 120, damping: 24, mass: 0.6 }
  );

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const count = ABOUT_SECTIONS.length;
    const metrics = () => {
      const span = Math.max(1, stage.offsetHeight - window.innerHeight);
      return { top: stage.getBoundingClientRect().top + window.scrollY, step: span / (showFooter ? count - 1 : count * 3) };
    };
    const reset = () => {
      const { top, step } = metrics();
      let phase = ((smoothProgress.get() * (count - 1)) % count + count) % count;
      if (showFooter && phase > count - 1) phase = phase > count - 0.5 ? 0 : count - 1;
      window.scrollTo({ top: top + (phase + (showFooter ? 0 : count)) * step, behavior: "instant" });
      scrollYProgress.set(phase / (count - 1));
      smoothProgress.jump(phase / (count - 1));
    };
    const sample = () => {
      const { top, step } = metrics();
      const state = aboutScrollState(window.scrollY - top, step, count, showFooter);
      setHoveredIndex(null);
      if (state.shift) {
        window.scrollTo({ top: window.scrollY + state.shift, behavior: "instant" });
        smoothProgress.jump(state.phase / (count - 1));
      }
      scrollYProgress.set(state.phase / (count - 1));
    };
    reset();
    window.addEventListener("scroll", sample, { passive: true });
    window.addEventListener("resize", reset);
    return () => { window.removeEventListener("scroll", sample); window.removeEventListener("resize", reset); };
  }, [showFooter, scrollYProgress, smoothProgress]);

  const onHoverCard = useCallback((index, leavingIndex) => {
    setHoveredIndex(current => index === null && current !== leavingIndex ? current : index);
  }, []);
  const pointLeader = useCallback(({ x, y }) => {
    const path = leaderRef.current;
    const title = readoutRef.current?.querySelector('[aria-hidden="false"] h1');
    if (!path || !title || !readoutRef.current.getBoundingClientRect().width) return;
    const stage = stageRef.current.querySelector(".about-stage").getBoundingClientRect();
    const target = title.getBoundingClientRect();
    path.setAttribute("d", `M ${x-stage.left} ${y-stage.top} L ${target.left-stage.left-16} ${target.top-stage.top+target.height/2}`);
  }, []);

  const rScale = useTransform(smoothProgress, [0, 0.25, 1], [1.12, 0.96, 0.9]);
  const rTranslateY = useTransform(smoothProgress, [0, 0.25, 1], [-14, 0, 6]);

  useEffect(() => {
    const unsubscribe = smoothProgress.on("change", (latest) => {
      const idxFloat = latest * (ABOUT_SECTIONS.length - 1);
      setActiveIndex(((Math.round(idxFloat) % ABOUT_SECTIONS.length) + ABOUT_SECTIONS.length) % ABOUT_SECTIONS.length);
    });
    return unsubscribe;
  }, [smoothProgress]);

  const jumpToCard = useCallback(
    (index) => {
      const stage = stageRef.current;
      if (!stage) {
        setActiveIndex(index);
        return;
      }
      const count = ABOUT_SECTIONS.length;
      const span = Math.max(1, stage.offsetHeight - window.innerHeight);
      const step = span / (showFooter ? count - 1 : count * 3);
      const stageTop = stage.getBoundingClientRect().top + window.scrollY;
      const current = smoothProgress.get() * (count - 1);
      const phase = showFooter ? Math.max(0, Math.min(count - 1, index)) : current + drumDelta(index, current, count);
      const targetY = stageTop + (phase + (showFooter ? 0 : count)) * step;
      window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [prefersReducedMotion, showFooter, smoothProgress]
  );

  const openSection = useCallback(
    (slug) => {
      setHoveredIndex(null);
      const bounds = cardBoundsRef.current.get(slug)?.();
      if (bounds) flushSync(() => setCardSource({ ...bounds, slug }));
      setSearchParams({ section: slug });
    },
    [setSearchParams]
  );

  const closeSection = useCallback(() => {
    setSearchParams({});
  }, [setSearchParams]);

  // ArrowUp / ArrowDown navigation when detail overlay is closed
  useEffect(() => {
    if (selectedSection) return undefined;
    const onKeyDown = (e) => {
      if (showFooter && (stageRef.current.getBoundingClientRect().bottom < window.innerHeight - 1 || (e.key === "ArrowDown" && activeIndex === ABOUT_SECTIONS.length - 1) || (e.key === "ArrowUp" && activeIndex === 0))) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        jumpToCard(activeIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        jumpToCard(activeIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, jumpToCard, selectedSection, showFooter]);

  const hasSelection = Boolean(selectedSection);
  useEffect(() => {
    if (!hasSelection) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflowY;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflowY = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflowY = previousRootOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [hasSelection]);


  return (
    <LayoutGroup id="about">
    <AtomicTransition>
      <div
        className="about-root"
        data-theme={isDark ? "dark" : "light"}
      >
        {!selectedSection && <button type="button" className="about-focusable glass-prism-card about-footer-toggle"
          aria-pressed={showFooter} aria-controls="site-footer" onClick={() => { setHoveredIndex(null); setShowFooter(value => !value); }}>
          {showFooter ? "Hide footer" : "Show footer"}
        </button>}
        {/* Unified Desktop + Mobile scroll-scrubbed 3D curved beveled glass card stage */}
        <section
          ref={stageRef}
          className="relative"
          style={{ position: "relative", height: `${showFooter ? ABOUT_SECTIONS.length * 64 : 100 + ABOUT_SECTIONS.length * 3 * 64}vh` }}
          aria-label="About sections 3D glass carousel"
          inert={selectedSection ? true : undefined}
        >
          <div className="about-stage sticky top-0 flex h-screen w-full items-center overflow-clip pt-20">
            <DustField isDark={isDark} />

            {/* Ambient subtle backdrop radial glow */}
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
              style={{
                background: isDark
                  ? "radial-gradient(circle at 42% 45%, rgba(92,189,185,0.09) 0%, rgba(0,0,0,0) 60%)"
                  : "radial-gradient(circle at 42% 45%, rgba(42,158,154,0.1) 0%, rgba(244,245,247,0) 60%)",
              }}
            />

            <div className="relative z-10 mx-auto grid h-full w-full max-w-6xl grid-cols-1 items-center gap-4 px-5 pb-6 md:grid-cols-12 md:gap-6 md:px-10 md:pb-0 lg:px-14">
              {/* 3D vertical curved arc of prismatic glass cards */}
              <div
                className="about-card-arc relative col-span-1 flex h-[47vh] items-center justify-center overflow-clip md:col-span-5 md:h-[74vh] md:overflow-visible"
                style={{
                  perspective: "none",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, var(--about-mask) 12%, var(--about-mask) 86%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, var(--about-mask) 12%, var(--about-mask) 86%, transparent 100%)",
                }}
              >
                <AboutCardDrum sections={ABOUT_SECTIONS} progress={smoothProgress}
                  isDark={isDark} reducedMotion={prefersReducedMotion} onOpen={openSection} boundsRef={cardBoundsRef}
                  loop={!showFooter} hoveredIndex={hoveredIndex} highlightedIndex={hoveredIndex ?? activeIndex} onHover={onHoverCard} onAnchor={pointLeader}
                  renderCard={(sec, idx, isMesh) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        openSection(sec.slug);
                      }}
                      onFocus={() => onHoverCard(idx)} onBlur={() => onHoverCard(null, idx)}
                      aria-label={`Open ${sec.title} (${sec.id} of ${ABOUT_SECTIONS.length})`}
                      className={isMesh ? "about-focusable about-card-face" : "about-focusable glass-prism-card about-fallback-card"}
                    >
                      <div className="relative z-10 flex flex-col gap-2.5">
                        <div
                          className="about-mono flex items-center justify-between text-[10px]"
                          style={{ color: "var(--about-ink-muted)" }}
                        >
                          {!/^\d{2}$/.test(sec.year) && <span>{sec.year}</span>}
                        </div>

                        <MotionDiv
                          transition={{ duration: prefersReducedMotion ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
                          className="about-card-image overflow-hidden rounded-lg">
                          <img
                            src={sec.image}
                            alt={sec.imageAlt}
                            className="glass-media-img h-full w-full object-cover"
                            loading={idx < 3 ? "eager" : "lazy"}
                          />
                        </MotionDiv>

                        <div className="pt-0.5">
                          <div className="about-display text-base font-medium leading-snug lg:text-lg">
                            {sec.title}
                          </div>
                          <div
                            className="about-mono mt-2 border-t pt-1.5 text-[9px]"
                            style={{
                              borderColor: "var(--about-glass-border)",
                              color: "var(--about-ink-muted)",
                            }}
                          >
                            {sec.category}
                          </div>
                        </div>
                      </div>
                    </button>
                  )} />
              </div>

              {/* Active card editorial readout + leader line (no numbering pills underneath) */}
              <div className="about-readout col-span-1 flex items-start gap-4 md:col-span-7 md:gap-5">


                <div ref={readoutRef} className="about-readout-window">
                  {ABOUT_SECTIONS.map((section, index) => (
                    <RollingSection key={section.slug} section={section} index={index}
                      count={ABOUT_SECTIONS.length} progress={smoothProgress}
                      reducedMotion={prefersReducedMotion} activeIndex={activeIndex} hoveredIndex={hoveredIndex} onOpen={openSection} />
                  ))}
                </div>
              </div>
            </div>

            <svg className="about-card-leader" aria-hidden="true"><path ref={leaderRef} /></svg>

            {/* Dockable stylized 3D glass "R" monogram (transparent crystal in dark mode, black quartz in light mode) */}
            <MotionDiv
              style={{
                scale: prefersReducedMotion ? 1 : rScale,
                y: prefersReducedMotion ? 0 : rTranslateY,
              }}
              className="pointer-events-auto absolute bottom-3 right-3 z-20 h-24 w-24 sm:bottom-5 sm:right-5 sm:h-32 sm:w-32 lg:bottom-6 lg:right-8 lg:h-48 lg:w-48 xl:h-56 xl:w-56"
            >
              <StylizedR3D
                isDark={isDark}
                reducedMotion={prefersReducedMotion}
                scrollProgress={smoothProgress}
                className="h-full w-full"
              />
            </MotionDiv>
          </div>
        </section>

        {cardSource && createPortal(
          <MotionDiv layoutId={prefersReducedMotion ? undefined : `about-image-${cardSource.slug}`}
            aria-hidden="true" initial={false}
            style={{ position: "fixed", left: cardSource.left, top: cardSource.top, width: cardSource.width, height: cardSource.height, opacity: 0, pointerEvents: "none" }} />,
          document.body
        )}

        {/* Click-to-Background Detail View Overlay rendered in document.body portal */}
        {typeof document !== "undefined" &&
          createPortal(
            <AnimatePresence>
              {selectedSection && (
                <SectionDetailOverlay
                  key={selectedSection.slug}
                  section={selectedSection}
                  isDark={isDark}
                  reducedMotion={prefersReducedMotion}
                  onClose={closeSection}
                  onSelectSection={openSection}
                />
              )}
            </AnimatePresence>,
            document.body
          )}
      </div>
    </AtomicTransition>
    </LayoutGroup>
  );
}
