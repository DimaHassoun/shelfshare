import type { LocationIdBrand, UserIdBrand } from "./brand";
// Password must meet: minimum 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
export type user = {
  id: UserIdBrand ;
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

// Password validation function
export const validatePassword = (password: string): boolean => {
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

// Get password validation error message
export const getPasswordError = (password: string): string | null => {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/\d/.test(password)) return "Password must contain at least one number";
  if (!/[@$!%*?&]/.test(password)) return "Password must contain at least one special character (@$!%*?&)";
  return null;
};