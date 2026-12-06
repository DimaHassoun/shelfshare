import type { LocationIdBrand, UserIdBrand } from "./brand";
// Password: 12 to 128 printable ASCII characters, spaces allowed, no composition rules (same as the server).
export type User = {
  id: UserIdBrand;
  Fname: string;
  Lname: string;
  username: string;
  mail: string;
  sharesEmail?: boolean;
  passward: string; // Validate with validatePassword()
  image?: string;
  PreferredHandOff?: string;
  isOpenLibrary?: boolean;
  publicLocationId?: LocationIdBrand; //location
  sharesInstagram?: boolean;
  instagramHandle?: string; // stored lower-case without "@"
  bio?: string;
};

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 128;

// Same rules as the server (SignupRequest). The server also checks a blocklist of common passwords
// and that the password differs from the username and email, and it stays the authority.
export const validatePassword = (password: string): boolean => {
  return getPasswordError(password) === null;
};

export const getPasswordError = (password: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must not exceed ${MAX_PASSWORD_LENGTH} characters`;
  }

  if (!/^[\x20-\x7E]+$/.test(password)) {
    return "Password can only contain English letters, numbers, spaces and standard symbols";
  }

  return null;
};

//username
export const validateUsername = (username: string): boolean => {
  return /^[a-z0-9_]{3,30}$/.test(username);
};

export const getUsernameError = (username: string): string | null => {
  if (!username) return "Username is required";

  if (username.length < 3 || username.length > 30) {
    return "Username must be between 3 and 30 characters";
  }

  if (!/^[a-z0-9_]+$/.test(username)) {
    return "Username can only contain lowercase letters, numbers, and underscores";
  }

  return null;
};

// Instagram username: same rule as the server (PrivacyUpdateRequest). The server stays the authority.
const INSTAGRAM_HANDLE_PATTERN = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z0-9._]{1,30}$/;

/** Trim, drop one leading "@" and lower-case, exactly like the server. */
export const normalizeInstagramHandle = (raw: string): string =>
  raw.trim().replace(/^@/, "").toLowerCase();

/** The handle is optional: an empty value is valid. Pass a normalized value. */
export const getInstagramHandleError = (handle: string): string | null => {
  if (!handle) return null;
  if (!INSTAGRAM_HANDLE_PATTERN.test(handle)) {
    return "Instagram username: up to 30 letters, numbers, periods or underscores (no leading, trailing or double periods)";
  }
  return null;
};

/** Builds the profile link. The pattern above guarantees no "/", "?" or "#" can reach the URL. */
export const toInstagramUrl = (handle: string): string =>
  `https://www.instagram.com/${encodeURIComponent(handle)}/`;