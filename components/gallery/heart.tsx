"use client";

// The like button from Lyket (MIT), github.com/lyket-dev/lyket: its Twitter
// style heart with the ring and dot burst, copied here as plain CSS. It counts
// on our own server, not on Lyket's.

import { useState } from "react";

const PATH =
  "M12 21.638h-.014C9.403 21.59 1.95 14.856 1.95 8.478c0-3.064 2.525-5.754 5.403-5.754 2.29 0 3.83 1.58 4.646 2.73.814-1.148 2.354-2.73 4.645-2.73 2.88 0 5.404 2.69 5.404 5.755 0 6.376-7.454 13.11-10.037 13.157H12z";
const OUTLINE =
  "M7.354 4.225c-2.08 0-3.903 1.988-3.903 4.255 0 5.74 7.034 11.596 8.55 11.658 1.518-.062 8.55-5.917 8.55-11.658 0-2.267-1.823-4.255-3.903-4.255-2.528 0-3.94 2.936-3.952 2.965-.23.562-1.156.562-1.387 0-.014-.03-1.425-2.965-3.954-2.965z";

const DOTS = ["lightcoral", "yellow", "pink", "lightseagreen", "orange", "aliceblue"];

export function HeartIcon({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={full ? PATH : PATH + OUTLINE} />
    </svg>
  );
}

export function Heart({ liked, total, onPress }: { liked: boolean; total: number; onPress: () => void }) {
  const [burst, setBurst] = useState(false);

  const press = () => {
    if (!liked) {
      setBurst(true);
      setTimeout(() => setBurst(false), 700);
    }
    onPress();
  };

  const dots = DOTS.map((color, i) => (
    <span key={color} style={{ transform: `rotate(${i * 60}deg)` }}>
      <i style={{ backgroundColor: color }} />
    </span>
  ));

  return (
    <div className={burst ? "rd-heart rd-heart--burst" : "rd-heart"}>
      <button type="button" aria-label="Like" aria-pressed={liked} onClick={press}>
        <span className="rd-heart__dots rd-heart__dots--turned">{dots}</span>
        <span className="rd-heart__dots">{dots}</span>
        <span className="rd-heart__ring" />
        <HeartIcon full={liked} />
      </button>
      <span className="rd-heart__count">{total}</span>
    </div>
  );
}
