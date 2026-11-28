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
import { spotlight } from "./content";

const people = spotlight.people;
const total = people.length;
const SWIPE = 50;
const HEIGHT_VARS = [
  "--featured-image-height",
  "--middle-image-height",
  "--last-image-height",
];

function Details({ person }: { person: (typeof people)[number] }) {
  return (
    <>
      <span className="rd-spotlight-card__title rd-label-text-regular">
        {person.role}
      </span>
      <h3 className="rd-spotlight-card__name">{person.name}</h3>
      <div className="rd-spotlight-card__description">
        <p>{person.text}</p>
      </div>
    </>
  );
}

// Desktop shows three stacked images, narrow screens show a looping slider.
export function Spotlight() {
  const root = useRef<HTMLDivElement>(null);
  const slides = useRef<HTMLOListElement>(null);
  const teaser = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const touchStart = useRef(0);
  const [step, setStep] = useState(0);
  const [mobile, setMobile] = useState(false);
  const [slide, setSlide] = useState({ index: total, animate: false });
  const [drag, setDrag] = useState(0);

  useEffect(() => {
    const check = () => setMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const measure = useCallback(() => {
    const list = slides.current;
    if (!list || !root.current || window.innerWidth < 1024) return;
    HEIGHT_VARS.forEach((name, i) => {
      const card = list.querySelector<HTMLElement>(
        `[data-display-position="${i + 1}"]`,
      );
      if (card?.offsetHeight) {
        root.current!.style.setProperty(name, `${card.offsetHeight}px`);
      }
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
    if (mobile) {
      if (slides.current) slides.current.style.minHeight = "";
      return;
    }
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
                width: "var(--mobile-infinite-slides-width)",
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
                data-carousel-slide={(i % total) + 1}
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
                  <img
                    src={person.image}
                    alt={person.alt}
                    width="1200"
                    height="1200"
                    onLoad={measure}
                  />
                </figure>
                <figcaption className="rd-show-for-sr">
                  Image of {person.role}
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
