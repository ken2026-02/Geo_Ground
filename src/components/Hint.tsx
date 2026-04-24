import { useState } from "react";

type HintProps = {
  text: string;
  title?: string;
  className?: string;
};

export function Hint({ text, title, className }: HintProps) {
  const [open, setOpen] = useState(false);

  return (
    <button
      type="button"
      className={`hint-badge ${className ?? ""}`}
      aria-label={title ?? text}
      onClick={() => setOpen((value) => !value)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      !
      {open && (
        <div className="hint-popup" role="tooltip">
          {text}
        </div>
      )}
    </button>
  );
}
