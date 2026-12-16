
import type { HandoffMethodDto } from "../api/dto.ts";

export const HAND_OFF_OPTIONS: HandoffMethodDto[] = [
  "NO_PREFERENCE",
  "MEET_NEARBY",
  "PICKUP_FROM_MY_LIBRARY",
  "MESSAGE_ME_FIRST",
];

/** Display labels of the server's HandoffMethod values. */
export const HANDOFF_LABEL: Record<HandoffMethodDto, string> = {
  NO_PREFERENCE: "No Preference",
  MEET_NEARBY: "Meet nearby",
  PICKUP_FROM_MY_LIBRARY: "Pickup from my library",
  MESSAGE_ME_FIRST: "Message me first",
};