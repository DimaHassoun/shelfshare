import type { LocationIdBrand, UserIdBrand } from "./brand";

export type User = {
  id: UserIdBrand;
  Fname: string;
  Lname: string;
  username: string;
  mail: string;
  sharesEmail?: boolean;
  image?: string;
  PreferredHandOff?: string;
  isOpenLibrary?: boolean;
  publicLocationId?: LocationIdBrand;
  sharesInstagram?: boolean;
  instagramHandle?: string;
  bio?: string;
};

const MAX_NAME_LENGTH = 50;

/**
 * Same rules as the server (SignupRequest and ProfileFirstnameLastnameUpdateRequest):
 * required, at most 50 characters, no whitespace at all. The value is NOT trimmed here:
 * the server validates the raw value, so a trailing space is an error on both sides.
 */
export const getNameError = (name: string, label: "First name" | "Last name"): string | null => {
  if (!name.trim()) return `${label} is required`;
  if (name.length > MAX_NAME_LENGTH) return `${label} must be at most ${MAX_NAME_LENGTH} characters`;
  if (/\s/.test(name)) return `${label} must not contain spaces`;
  return null;
};

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 128;

// Same rules as the server (SignupRequest).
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

export const getEmailError = (mail: string): string | null => {
  const normalized = normalizeEmail(mail);

  if (!normalized) {
    return "Email is required";
  }

  if (normalized.length > 254) {
    return "Email must be at most 254 characters";
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
    return "Invalid email address";
  }

  return null;
};

/** NFKC, trim and lower-case, exactly like SignupRequest. */
export const normalizeEmail = (mail: string): string =>
  mail.normalize("NFKC").trim().toLowerCase();

// Username: 3–30 English letters, numbers, or underscores.
// Uppercase and lowercase letters are allowed.
export const validateUsername = (username: string): boolean => {
  return /^[a-zA-Z0-9_]{3,30}$/.test(username);
};

export const getUsernameError = (username: string): string | null => {
  if (!username) return "Username is required";

  if (!validateUsername(username)) {
    return "Username must be 3–30 characters and contain only English letters, numbers, or underscores";
  }

  return null;
};

// Instagram username: same rule as the server (PrivacyUpdateRequest).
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

/** Builds the profile link. */
export const toInstagramUrl = (handle: string): string =>
  `https://www.instagram.com/${encodeURIComponent(handle)}/`;