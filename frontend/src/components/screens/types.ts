export type Screen = "SETUP" | "INTERVIEW" | "SCORECARD";

export interface ChatMessage {
  id: string;
  role: "agent" | "candidate";
  text: string;
  dayBadge?: string;
  timestamp: Date;
}
