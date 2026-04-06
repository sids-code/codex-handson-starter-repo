export function normalizeEmail(email: string | null | undefined) {
  return (email ?? "").trim().toLowerCase();
}

export function normalizeSlackUsername(value: string | null | undefined) {
  const cleaned = (value ?? "").trim().replace(/^@+/, "");
  return cleaned || null;
}
