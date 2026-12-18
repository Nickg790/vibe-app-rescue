import { scryptSync, timingSafeEqual } from "node:crypto";

export function checkPassword(users, email, password) {
  const user = users.find((candidate) => candidate.email === String(email).toLowerCase());
  if (!user) return null;
  const [salt, hash] = user.passwordHash.split(":");
  const matches = timingSafeEqual(scryptSync(String(password), salt, 64), Buffer.from(hash, "hex"));
  return matches ? user : null;
}
