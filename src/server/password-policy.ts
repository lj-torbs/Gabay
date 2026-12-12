// Base words people append digits to. Checked after normalising, so "Password1234!",
// "p@ssw0rd2026" and "QWERTY123456" all match.
const COMMON_BASES = new Set([
  "password", "passw0rd", "pass", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn", "zxcvbnm",
  "iloveyou", "letmein", "welcome", "admin", "administrator", "login", "master", "changeme",
  "abc", "abcd", "abcdef", "monkey", "dragon", "football", "baseball", "basketball", "princess",
  "sunshine", "superman", "batman", "trustno", "shadow", "michael", "jordan", "hello", "freedom",
  "whatever", "starwars", "gabay", "philippines", "pilipinas", "mahalkita", "iloveyou", "secret",
]);

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

/** Lowercase, undo common letter-for-symbol swaps, then drop trailing digits and symbols. */
function baseWord(password: string): string {
  const trimmed = password.toLowerCase().replace(/[^a-z]+$/, "");
  const swapped = [...trimmed].map((c) => LEET[c] ?? c).join("");
  return swapped.replace(/[^a-z]+$/, "").replace(/^[^a-z]+/, "");
}

/** Returns a message if the password is unacceptable, otherwise null. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 10) return "Use at least 10 characters.";
  if (password.length > 128) return "Use at most 128 characters.";
  const lower = password.toLowerCase();
  if (/^\d+$/.test(password)) return "Use more than just numbers.";
  if (new Set(lower).size < 5) return "Use a more varied password.";
  const base = baseWord(password);
  if (COMMON_BASES.has(base) || COMMON_BASES.has(lower.replace(/[^a-z]+$/g, ""))) {
    return "That password is too common.";
  }
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  if (local.length >= 4 && lower.includes(local)) return "Don't include your email name in your password.";
  return null;
}
