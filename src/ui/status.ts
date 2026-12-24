import type { AwardResult, Status } from "../engine/types";
import { money } from "../engine/engine";

export const STATUS: Record<Status, { label: string; mark: string }> = {
  safe: { label: "Safe", mark: "✓" },
  at_risk: { label: "At risk", mark: "!" },
  lost: { label: "Lost", mark: "✕" },
  pay_back: { label: "Pay back", mark: "$" },
  reduced: { label: "Smaller", mark: "↓" },
  cannot_tell: { label: "Cannot tell", mark: "?" },
};

export const headline = (r: AwardResult) =>
  r.status === "pay_back" ? `Pay back ${money(r.owed)}`
  : r.status === "reduced" ? `Smaller by ${money(r.less)}` : STATUS[r.status].label;
