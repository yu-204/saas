export const reasons = [
  "Too expensive",
  "Wrong location",
  "Too small",
  "Interior style",
  "Missing features",
  "Other",
] as const;
export type Reason = (typeof reasons)[number];
export type Choice =
  | { status: "saved" | "neutral" }
  | { status: "rejected"; reason: Reason | null };
export type Preferences = {
  revision: number;
  scope: string;
  homes: {
    id: string;
    property: string;
    choice: Choice;
    restoreSaved: boolean;
  }[];
  sent: boolean;
  viewingStatus: "current" | "edited" | null;
};
export type Change =
  { action: "draft"; id: string; choice: Choice } | { action: "send" };
