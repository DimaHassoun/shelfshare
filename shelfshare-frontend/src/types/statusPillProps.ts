export type StatusPillProps =
  | { status: "free" }
  | { status: "sale"; price: string }
  | { status: "display" };
