/* eslint-disable @next/next/no-img-element */
"use client";

import {
  TouchEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Person } from "./content";

const SWIPE = 50;
const HEIGHT_VARS = [
  "--featured-image-height",
  "--middle-image-height",
  "--last-image-height",
];
// Widths of the three desktop cards in home.css, as a share of the list.
const WIDTHS = [0.5833, 0.4167, 0.25];
const DESKTOP_CARDS = WIDTHS.length;
const COLOURS = 3;

function Details({ person }: { person: Person }) {
  return (
    <>
      <span className="rd-spotlight-card__title rd-label-text-regular">
        {person.role}
      </span>
      <h3 className="rd-spotlight-card__name">{person.name}</h3>
      {person.text && (
        <div className="rd-spotlight-card__description">
          <p>{person.text}</p>
        </div>
      )}
    </>
  );
}

// Desktop shows the first three people as stacked images, narrow screens show
// everyone in a looping slider.
export function Spotlight({ people }: { people: Person[] }) {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const check = () => setMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // A new carousel on each side of the breakpoint, so it starts at the front.
  return (
    <Carousel
      key={mobile ? "narrow" : "wide"}
      mobile={mobile}
      people={mobile ? people : people.slice(0, DESKTOP_CARDS)}
    />
  );
}

function Carousel({ people, mobile }: { people: Person[]; mobile: boolean }) {
  const total = people.length;
  const root = useRef<HTMLDivElement>(null);
  const slides = useRef<HTMLOListElement>(null);
  const teaser = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const touchStart = useRef(0);
  const [step, setStep] = useState(0);
  const [slide, setSlide] = useState({ index: total, animate: false });
  const [drag, setDrag] = useState(0);

  const measure = useCallback(() => {
    const list = slides.current;
    if (!list || !root.current || window.innerWidth < 1024) return;
    HEIGHT_VARS.forEach((name, i) => {
      const card = list.querySelector<HTMLElement>(
        `[data-display-position="${i + 1}"]`,
      );
      // With fewer than three people, keep the space the missing card had.
      const height = card?.offsetHeight || list.offsetWidth * WIDTHS[i];
      root.current!.style.setProperty(name, `${height}px`);
    });
    const featured = list.querySelector<HTMLElement>(
      '[data-display-position="1"]',
    );
    if (featured) {
      list.style.minHeight = `${
        featured.offsetHeight +
        (teaser.current?.offsetHeight ?? 0) +
        (controls.current?.offsetHeight ?? 0)
      }px`;
    }
  }, []);

  useLayoutEffect(() => {
    if (mobile) return;
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mobile, measure]);

  const move = (direction: 1 | -1) => {
    setStep((s) => (s + direction + total) % total);
    if (mobile) {
      setSlide((s) => {
        // stay inside the three copies even when clicked quickly
        const next = s.index + direction;
        return {
          index: next < 0 || next >= total * 3 ? total + direction : next,
          animate: true,
        };
      });
    }
  };

  // after sliding into a cloned copy, jump back to the middle copy
  const settle = () =>
    setSlide((s) => {
      if (s.index >= total && s.index < total * 2) return s;
      return { index: (s.index % total) + total, animate: false };
    });

  const cards = mobile ? [...people, ...people, ...people] : people;

  return (
    <div
      className="rd-spotlight-card-carousel"
      ref={root}
      tabIndex={0}
      role="region"
      aria-label="Spotlight Carousel"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
    >
      <ol
        className="rd-spotlight-card-carousel__slides"
        ref={slides}
        style={
          mobile
            ? {
                // three copies of the list, side by side
                width: `calc(${total * 3} * var(--mobile-card-width) + ${total * 3 - 1} * var(--mobile-slide-gap))`,
                transform: `translateX(calc(${slide.index} * (-1 * var(--mobile-card-width) - var(--mobile-slide-gap)) + ${drag}px))`,
                transition: slide.animate ? "transform 300ms ease-out" : "none",
              }
            : undefined
        }
        onTransitionEnd={(e) => {
          if (mobile && e.propertyName === "transform") settle();
        }}
        onTouchStart={(e: TouchEvent) => {
          if (!mobile) return;
          touchStart.current = e.touches[0].clientX;
          setSlide((s) => ({ ...s, animate: false }));
        }}
        onTouchMove={(e: TouchEvent) => {
          if (mobile) setDrag(e.touches[0].clientX - touchStart.current);
        }}
        onTouchEnd={(e: TouchEvent) => {
          if (!mobile) return;
          const delta = e.changedTouches[0].clientX - touchStart.current;
          setDrag(0);
          if (Math.abs(delta) > SWIPE) move(delta > 0 ? -1 : 1);
          else setSlide((s) => ({ ...s, animate: true }));
        }}
      >
        {cards.map((person, i) => {
          const position = ((((i - step) % total) + total) % total) + 1;
          const current = mobile ? i === slide.index : position === 1;
          return (
            <li key={`${i}-${person.name}`}>
              <article
                className="rd-spotlight-card"
                aria-label={`Card ${(i % total) + 1} of ${total}`}
                aria-hidden={!current}
                data-carousel-slide={((i % total) % COLOURS) + 1}
                data-display-position={mobile ? (i % total) + 1 : position}
              >
                <figure
                  className="rd-spotlight-card__image"
                  onClick={() => {
                    if (mobile) return;
                    if (position === 2) move(1);
                    if (position === 3) move(-1);
                  }}
                >
                  {person.image ? (
                    <img
                      src={person.image}
                      alt={person.alt}
                      width="1200"
                      height="1200"
                      loading="lazy"
                      onLoad={measure}
                    />
                  ) : (
                    <span
                      className="rd-spotlight-card__initial"
                      aria-hidden="true"
                    >
                      {Array.from(person.name.trim())[0]}
                    </span>
                  )}
                </figure>
                <figcaption className="rd-show-for-sr">
                  {person.alt}
                </figcaption>
                <div className="rd-spotlight-card__content">
                  <Details person={person} />
                </div>
              </article>
            </li>
          );
        })}
      </ol>
      <div className="rd-spotlight-card-carousel__teaser" ref={teaser}>
        <Details person={people[step]} />
      </div>
      <div className="rd-spotlight-card-carousel__controls" ref={controls}>
        <div
          className="rd-pagination-controls"
          aria-label="Pagination controls"
        >
          <button
            type="button"
            className="rd-button rd-pagination-controls__prev"
            aria-label="Previous"
            onClick={() => move(-1)}
          >
            <img
              src="/rd/img/arrow-left.svg"
              alt="Previous arrow"
              width="16"
              height="16"
            />
          </button>
          <div className="rd-pagination-controls__counter">
            <span className="rd-pagination-controls__current">{step + 1}</span>
            <span className="rd-pagination-controls__separator">/</span>
            <span className="rd-pagination-controls__total">{total}</span>
          </div>
          <button
            type="button"
            className="rd-button rd-pagination-controls__next"
            aria-label="Next"
            onClick={() => move(1)}
          >
            <img
              src="/rd/img/arrow-right.svg"
              alt="Next arrow"
              width="16"
              height="16"
            />
          </button>
        </div>
      </div>
    </div>
  );
}
