import "./spinner.css";

/** Spans, not divs, so it can sit inside a paragraph or a button. */
export function Spinner({
  label = "Loading",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span className={`scaling-squares-spinner ${className}`}>
      <span className="square" />
      <span className="square" />
      <span className="square" />
      <span className="square" />
      <span className="scaling-squares-spinner__label">{label}</span>
    </span>
  );
}
