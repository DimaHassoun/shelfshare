import type { DemoCredentialsDto } from "../api/dto.ts";

const KEY = "shelfshare:demo-credentials";

/** Throwaway demo credentials only, kept for this browser tab. */
export function saveDemoCredentials(credentials: DemoCredentialsDto) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(credentials));
  } catch { /* storage blocked: the demo still works */ }
}

export function readDemoCredentials(): DemoCredentialsDto | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DemoCredentialsDto) : null;
  } catch {
    return null;
  }
}

/** After a password change the saved password is wrong: keep only the email. */
export function forgetDemoPassword(username: string | undefined) {
  const saved = readDemoCredentials();
  if (saved && saved.email.split("@")[0] === username) {
    saveDemoCredentials({ ...saved, password: "" });
  }
}