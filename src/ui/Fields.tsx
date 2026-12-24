import { useEffect, useState } from "react";

/** A number box that lets people clear it and retype. */
export function NumberField(p: {
  id: string; label: string; value: number | null; onChange: (n: number | null) => void;
  optional?: boolean; blank?: string; step?: number; max?: number; help?: string;
}) {
  const [text, setText] = useState(p.value === null ? "" : String(p.value));
  useEffect(() => {
    if ((text === "" ? null : Number(text)) !== p.value) setText(p.value === null || Number.isNaN(p.value) ? "" : String(p.value));
    // Only follow changes from outside, such as loading the example.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.value]);
  return (
    <label className="field" htmlFor={p.id}>
      <span>{p.label}</span>
      <input id={p.id} type="number" inputMode="decimal" min={0} max={p.max} step={p.step ?? 1} value={text}
        placeholder={p.blank ?? (p.optional ? "Not sure" : "0")}
        onChange={(e) => {
          setText(e.target.value);
          p.onChange(e.target.value === "" ? (p.optional ? null : 0) : Number(e.target.value));
        }} />
      {p.help && <small>{p.help}</small>}
    </label>
  );
}
