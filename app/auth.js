import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_SECONDS = 8 * 60 * 60;
const sessions = new Map(); // session ID -> { userId, expires }

export function checkPassword(users, email, password) {
  const user = users.find((candidate) => candidate.email === String(email).toLowerCase());
  if (!user) return null;
  const [salt, hash] = user.passwordHash.split(":");
  const matches = timingSafeEqual(scryptSync(String(password), salt, 64), Buffer.from(hash, "hex"));
  return matches ? user : null;
}

export function startSession(response, user) {
  const id = randomBytes(32).toString("hex");
  sessions.set(id, { userId: user.id, expires: Date.now() + SESSION_SECONDS * 1000 });
  setSessionCookie(response, id, SESSION_SECONDS);
}

export function findSessionUser(request, users) {
  const session = sessions.get(readSessionId(request));
  if (!session || session.expires < Date.now()) return null;
  return users.find((user) => user.id === session.userId) ?? null;
}

export function endSession(request, response) {
  sessions.delete(readSessionId(request));
  setSessionCookie(response, "", 0);
}

function readSessionId(request) {
  return /(?:^|;\s*)session=([0-9a-f]{64})/.exec(request.headers.cookie ?? "")?.[1];
}

function setSessionCookie(response, id, maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `session=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`,
  );
}
