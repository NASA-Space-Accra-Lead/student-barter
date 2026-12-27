import { CAMPUSES, CATEGORIES } from "@/lib/match";

// Starts with a letter; then letters, spaces, apostrophes, dots or hyphens
const NAME = new RegExp("^\\p{L}[\\p{L}\\p{M}'’ .\\-]{1,59}$", "u");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function checkSignup(v: {
  name: string;
  email: string;
  password: string;
  university: string;
  want: string;
}): string | null {
  if (!NAME.test(v.name)) return "Enter your name using letters only, not numbers.";
  if (v.email.length > 254 || !EMAIL.test(v.email)) return "Enter a valid email address.";
  if (v.password.length < 8 || !/[A-Za-z]/.test(v.password) || !/\d/.test(v.password))
    return "Password needs at least 8 characters, with a letter and a number.";
  if (!(CAMPUSES as readonly string[]).includes(v.university)) return "Choose a campus from the list.";
  if (v.want && !(CATEGORIES as readonly string[]).includes(v.want)) return "Choose a category from the list.";
  return null;
}