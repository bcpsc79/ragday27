"use client";

import { CSSProperties, useEffect, useRef, useState } from "react";
import { heroPanels, heroVideo } from "./content";

const TOTAL = heroPanels.length + 1;

export function HeroAccordion() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const setWidths = () => {
      const el = root.current;
      if (!el) return;
      const multiplier =
        parseFloat(
          getComputedStyle(el).getPropertyValue("--open-multiplier"),
        ) || 0;
      const units = TOTAL - 1 + multiplier;
      const scrollbar =
        window.innerWidth - document.documentElement.clientWidth;
      const unit = `(100vw - ${scrollbar}px) / ${units}`;
      el.style.setProperty("--total-units", String(units));
      el.style.setProperty(
        "--open-panel-width",
        `calc(${unit} * ${multiplier})`,
      );
      el.style.setProperty("--closed-panel-width", `calc(${unit})`);
    };
    setWidths();
    window.addEventListener("resize", setWidths);
    return () => window.removeEventListener("resize", setWidths);
  }, []);

  const open = (index: number) => {
    if (index === active) return;
    setLeaving(active);
    setPlaying(false);
    setActive(index);
  };

  const panelProps = (index: number, kind: string) => ({
    className: [
      "rd-hero-accordion__panel",
      `rd-hero-accordion__panel--${kind}`,
      active === index ? "rd-active" : "",
      leaving === index ? "rd-transitioning-to-inactive" : "",
    ]
      .filter(Boolean)
      .join(" "),
    role: "button",
    tabIndex: 0,
    "aria-expanded": active === index,
    onClick: () => open(index),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(index);
      }
    },
    onTransitionEnd: () => leaving === index && setLeaving(null),
  });

  return (
    <div
      className="rd-hero-accordion"
      style={{ "--total-panels": TOTAL } as CSSProperties}
      ref={root}
    >
      <div {...panelProps(0, "video_panel")}>
        <div className="rd-hero-accordion__panel-inner">
          <div className="rd-hero-accordion__video-wrapper">
            <div className="rd-hero-accordion__video-box">
              <div
                className={`rd-hero-accordion__video-overlay${playing ? " rd-hidden" : ""}`}
                onClick={() => active === 0 && setPlaying(true)}
              >
                <picture className="rd-hero-accordion__video-thumbnail">
                  <img
                    className="rd-hero-accordion__video-thumbnail"
                    src={heroVideo.image}
                    alt={heroVideo.alt}
                    width="1913"
                    height="1077"
                  />
                </picture>
                <button
                  className="rd-btn rd-btn-play rd-btn-play--vimeo rd-hero-accordion__video-play-button"
                  type="button"
                  aria-label={`Play ${heroVideo.label} video`}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <path
                      className="rd-icon"
                      d="M19 12C19 12.3557 18.8111 12.6846 18.5039 12.8638L6.50387 19.8638C6.19458 20.0442 5.81243 20.0455 5.50194 19.8671C5.19145 19.6888 5 19.3581 5 19L5 5C5 4.64193 5.19145 4.3112 5.50194 4.13286C5.81243 3.95452 6.19458 3.9558 6.50387 4.13622L18.5039 11.1362C18.8111 11.3154 19 11.6443 19 12Z"
                    />
                  </svg>
                  <span className="rd-show-for-sr">Play video</span>
                </button>
              </div>
              {playing && (
                <iframe
                  src={`${heroVideo.videoUrl}?autoplay=1&mute=1`}
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  title={heroVideo.label}
                />
              )}
            </div>
            <p className="rd-hero-accordion__label">{heroVideo.label}</p>
          </div>
        </div>
        <div
          className={`rd-hero-accordion__details${playing ? " rd-hidden" : ""}`}
        >
          <p className="rd-hero-accordion__label">{heroVideo.label}</p>
          <p className="rd-hero-accordion__heading">{heroVideo.text}</p>
        </div>
      </div>

      {heroPanels.map((panel, i) => (
        <div {...panelProps(i + 1, "image_text_panel")} key={panel.label}>
          <div className="rd-hero-accordion__panel-inner">
            <div className="rd-hero-accordion__details">
              <div className="rd-hero-accordion__details-inner">
                <p className="rd-hero-accordion__label">{panel.label}</p>
                <div>
                  <p className="rd-hero-accordion__heading">{panel.heading}</p>
                  <p className="rd-hero-accordion__description">
                    {panel.description}
                  </p>
                </div>
                <div>
                  <a
                    className="rd-hero-accordion__cta"
                    href={panel.cta.href}
                    tabIndex={active === i + 1 ? 0 : -1}
                  >
                    {panel.cta.label}
                  </a>
                </div>
              </div>
            </div>
            <div className="rd-hero-accordion__image-box">
              <p className="rd-hero-accordion__label">{panel.label}</p>
              <picture className="rd-hero-accordion__image">
                <img
                  className="rd-hero-accordion__image"
                  src={panel.image}
                  alt=""
                  width="1080"
                  height="1080"
                />
              </picture>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
