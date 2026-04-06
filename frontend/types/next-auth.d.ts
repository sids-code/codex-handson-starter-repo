import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id?: string;
      authProvider?: string;
      authSubject?: string;
      slackUsername?: string;
    };
  }

  interface User {
    authProvider?: string;
    authSubject?: string;
    slackUsername?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    authProvider?: string;
    authSubject?: string;
    slackUsername?: string;
  }
}
