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

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 128;

// Password validation function
export const validatePassword = (password: string): boolean => {
  return getPasswordError(password) === null;
};

// Get password validation error message
export const getPasswordError = (password: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must not exceed ${MAX_PASSWORD_LENGTH} characters`;
  }
  if (!/^[\x20-\x7E]+$/.test(password)) {
    return "Password contains unsupported characters";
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