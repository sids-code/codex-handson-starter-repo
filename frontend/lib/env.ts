const splitCsv = (value?: string) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

export const appEnv = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: process.env.DATABASE_URL,
  nextAuthSecret: process.env.NEXTAUTH_SECRET,
  openAiEmailDomain: (process.env.OPENAI_EMAIL_DOMAIN ?? "openai.com").toLowerCase(),
  allowDevAuth: process.env.ALLOW_DEV_AUTH === "true",
  devAuthPasscode: process.env.DEV_AUTH_PASSCODE ?? "local-dev-only",
  allowedEmails: splitCsv(process.env.ALLOWED_EMAILS),
  adminEmails: splitCsv(process.env.ADMIN_EMAILS),
};

export function isProduction() {
  return appEnv.nodeEnv === "production";
}

export function isAuthorizedEmail(email: string) {
  const normalized = email.trim().toLowerCase();

  if (!normalized) return false;

  if (!isProduction() && appEnv.allowDevAuth) {
    return true;
  }

  return (
    normalized.endsWith(`@${appEnv.openAiEmailDomain}`) ||
    appEnv.allowedEmails.includes(normalized)
  );
}

export function isAdminEmail(email: string) {
  return appEnv.adminEmails.includes(email.trim().toLowerCase());
}
