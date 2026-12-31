import { useEffect, useState } from "react";
import { addAnnounceListener } from "../../utils/announce.ts";

export default function LiveAnnouncer() {
  const [message, setMessage] = useState("");
  useEffect(() => addAnnounceListener(setMessage), []);
  return <p className="sr-only" role="status">{message}</p>;
}