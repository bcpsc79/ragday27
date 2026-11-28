// Button label that rolls on hover, as in the original design.
export function RollText({ children }: { children: string }) {
  return (
    <span className="rd-btn-primary__roller">
      <span className="rd-btn-primary__rolltext">
        <span className="rd-btn-primary__text">{children}</span>
        <span
          className="rd-btn-primary__text rd-btn-primary__text--roll-in"
          aria-hidden="true"
        >
          {children}
        </span>
      </span>
    </span>
  );
}
