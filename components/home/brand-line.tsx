"use client";

import { useEffect, useRef } from "react";
import { headline } from "./content";

const PAUSE = 3000;

// Rotating second half of the tagline.
export function BrandLine() {
  const list = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const style = getComputedStyle(el);
    const read = (name: string, fallback: number) => {
      const value = parseFloat(style.getPropertyValue(name));
      return Number.isNaN(value) ? fallback : value;
    };
    const lineHeight = read("--line-height-multiplier", 1);
    const duration = read("--animation-duration-in-ms", 1000);
    const delay = read("--kinetic-animation-delay-ms", 0);
    const total = headline.phrases.length;
    let index = 0;
    let timer: number;

    const roll = () => {
      index += 1;
      el.style.transition = `transform ${duration}ms ease-in-out`;
      el.style.transform = `translateY(-${index * lineHeight}em)`;
      timer = window.setTimeout(() => {
        if (index >= total) {
          el.style.transition = "none";
          el.style.transform = "translateY(0)";
          index = 0;
        }
        timer = window.setTimeout(roll, PAUSE);
      }, duration + 100);
    };

    timer = window.setTimeout(roll, delay + PAUSE);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="rd-kinetic-type-brand-line">
      <h2 className="rd-kinetic-type-brand-line__heading">
        <span
          className="rd-kinetic-type-brand-line__full-text"
          aria-hidden="true"
        >
          <span>{headline.lead}</span>
          <span className="rd-kinetic-type-brand-line__space-char">&nbsp;</span>
          <span className="rd-kinetic-type-brand-line__phrase-wrapper">
            <span
              className="rd-kinetic-type-brand-line__phrase-list"
              ref={list}
            >
              {[...headline.phrases, ...headline.phrases].map((phrase, i) => (
                <span className="rd-kinetic-type-brand-line__phrase" key={i}>
                  {phrase}
                </span>
              ))}
            </span>
          </span>
        </span>
        <span className="rd-kinetic-type-brand-line__sr-text rd-show-for-sr">
          {headline.screenReader}
        </span>
      </h2>
    </div>
  );
}
