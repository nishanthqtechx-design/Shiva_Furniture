export function normalizeAuthToken(token) {
  if (typeof token !== "string") return "";
  return token.trim().replace(/^Bearer\s+/i, "").trim();
}
