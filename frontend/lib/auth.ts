import { getServerSession, type NextAuthOptions } from "next-auth";
import type { OAuthConfig } from "next-auth/providers/oauth";
import CredentialsProvider from "next-auth/providers/credentials";
import SlackProvider from "next-auth/providers/slack";
import { z } from "zod";

import { appEnv } from "@/lib/env";
import { normalizeEmail, normalizeSlackUsername } from "@/lib/identity";

function buildInternalSsoProvider(): OAuthConfig<Record<string, unknown>> | null {
  const clientId = process.env.INTERNAL_SSO_CLIENT_ID;
  const clientSecret = process.env.INTERNAL_SSO_CLIENT_SECRET;
  const issuer = process.env.INTERNAL_SSO_ISSUER;
  const authorizationUrl = process.env.INTERNAL_SSO_AUTHORIZATION_URL;
  const tokenUrl = process.env.INTERNAL_SSO_TOKEN_URL;
  const userinfoUrl = process.env.INTERNAL_SSO_USERINFO_URL;

  if (!clientId || !clientSecret) {
    return null;
  }

  if (!issuer && (!authorizationUrl || !tokenUrl || !userinfoUrl)) {
    return null;
  }

  return {
    id: "internal-sso",
    name: "Internal SSO",
    type: "oauth",
    clientId,
    clientSecret,
    issuer,
    checks: ["pkce", "state"],
    idToken: true,
    authorization: issuer
      ? { params: { scope: process.env.INTERNAL_SSO_SCOPE ?? "openid profile email" } }
      : {
          url: authorizationUrl,
          params: { scope: process.env.INTERNAL_SSO_SCOPE ?? "openid profile email" },
        },
    token: issuer ? undefined : tokenUrl,
    userinfo: issuer ? undefined : userinfoUrl,
    profile(profile) {
      return {
        id: String(profile.sub ?? profile.id ?? profile.email),
        name: String(profile.name ?? profile.preferred_username ?? profile.email ?? "OpenAI Employee"),
        email: String(profile.email ?? ""),
      };
    },
  };
}

const localCredentialsSchema = z.object({
  email: z.string().email(),
  slackUsername: z.string().optional(),
  devPasscode: z.string().min(1),
});

const providers: NextAuthOptions["providers"] = [];

if (process.env.SLACK_CLIENT_ID && process.env.SLACK_CLIENT_SECRET) {
  providers.push(
    SlackProvider({
      clientId: process.env.SLACK_CLIENT_ID,
      clientSecret: process.env.SLACK_CLIENT_SECRET,
    }),
  );
}

const internalSsoProvider = buildInternalSsoProvider();
if (internalSsoProvider) {
  providers.push(internalSsoProvider);
}

if (appEnv.allowDevAuth) {
  providers.push(
    CredentialsProvider({
      id: "dev-credentials",
      name: "Local Dev Access",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "name@openai.com" },
        slackUsername: { label: "Slack username", type: "text", placeholder: "@alex" },
        devPasscode: { label: "Dev passcode", type: "password" },
      },
      async authorize(credentials) {
        const parsed = localCredentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        if (parsed.data.devPasscode !== appEnv.devAuthPasscode) {
          return null;
        }

        return {
          id: normalizeEmail(parsed.data.email),
          email: normalizeEmail(parsed.data.email),
          name: parsed.data.email,
          authProvider: "local-dev",
          authSubject: normalizeEmail(parsed.data.email),
          slackUsername: normalizeSlackUsername(parsed.data.slackUsername) ?? undefined,
        };
      },
    }),
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/",
  },
  callbacks: {
    async signIn({ user }) {
      return Boolean(user.email);
    },
    async jwt({ token, account, profile, user }) {
      if (account?.provider) {
        token.authProvider = account.provider;
      }

      if (account?.providerAccountId) {
        token.authSubject = account.providerAccountId;
      }

      if (profile && typeof profile === "object") {
        const maybeSlackUsername =
          (profile as { user_name?: string; preferred_username?: string }).user_name ??
          (profile as { preferred_username?: string }).preferred_username;

        if (maybeSlackUsername) {
          token.slackUsername = normalizeSlackUsername(maybeSlackUsername) ?? undefined;
        }
      }

      if (user?.authProvider) {
        token.authProvider = user.authProvider;
      }

      if (user?.authSubject) {
        token.authSubject = user.authSubject;
      }

      if (user?.slackUsername) {
        token.slackUsername = normalizeSlackUsername(user.slackUsername) ?? undefined;
      }

      return token;
    },
    async session({ session, token }) {
      if (!session.user) {
        return session;
      }

      session.user.id = token.sub;
      session.user.authProvider = token.authProvider;
      session.user.authSubject = token.authSubject ?? token.sub;
      session.user.slackUsername = token.slackUsername;
      session.user.email = normalizeEmail(session.user.email);

      return session;
    },
  },
};

export function getEnabledAuthProviders() {
  return providers.map((provider) => ({ id: provider.id, name: provider.name }));
}

export async function getServerAuthSession() {
  return getServerSession(authOptions);
}
