"use client";

import { useEffect, useRef, useState } from "react";
import { impact } from "./content";

// Ten stand-in digits that roll past before the real one lands.
const ROLL = ["3413147125", "8069527314"];

function Stat({ value, label }: { value: string; label: string }) {
  const number = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!number.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(number.current);
    return () => observer.disconnect();
  }, []);

  const characters = value.split("");

  return (
    <div className="rd-impact-stat">
      <div className="rd-impact-stat__content">
        <div className="rd-impact-stat__number" aria-label={value} ref={number}>
          {characters.map((char, i) => {
            const isDigit = /\d/.test(char);
            // digits are numbered in order so each rolls with its own timing
            const order = characters
              .slice(0, i + 1)
              .filter((c) => /\d/.test(c)).length;
            return (
              <div
                className={`rd-impact-stat__digit-window${isDigit ? " rd-impact-stat__digit-window--animated" : ""}`}
                key={i}
                aria-hidden="true"
              >
                <div
                  className={[
                    "rd-impact-stat__digit",
                    isDigit ? `rd-impact-stat__digit--${order}` : "",
                    visible ? "rd-animate" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  data-fake={
                    isDigit ? ROLL[(order - 1) % ROLL.length] : undefined
                  }
                >
                  {char}
                </div>
              </div>
            );
          })}
        </div>
        <div className="rd-impact-stat__details">
          <h3 className="rd-impact-stat__heading">{label}</h3>
        </div>
      </div>
    </div>
  );
}

export function ImpactStats() {
  return (
    <div className="rd-impact-number-block">
      {impact.stats.map((stat) => (
        <Stat {...stat} key={stat.label} />
      ))}
    </div>
  );
}
