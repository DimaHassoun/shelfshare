import type { LocationIdBrand, UserIdBrand } from "./brand";
// Password must meet: minimum 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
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
  sharesWhatsApp?: boolean;
  whatsAppNumber?: string;
  bio?: string;
};

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

// Password must contain at least 8 characters,
// including uppercase, lowercase, a number, and a special character.
// Only printable ASCII characters are allowed.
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

  if (!/^[\x21-\x7E]+$/.test(password)) {
    return "Password can only contain English letters, numbers, and printable symbols (no spaces)";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number";
  }

  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return "Password must contain at least one special character";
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