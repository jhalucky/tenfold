import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authenticateCredentials } from "@/features/auth/server/authenticate";
import { loginSchema } from "@/features/auth/schema/auth";
import type { MembershipRole } from "@/lib/permissions/can";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        portal: { label: "Portal", type: "text" },
      },
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }
        const result = await authenticateCredentials(
          parsed.data.email,
          parsed.data.password,
          parsed.data.portal,
        );
        if (!result.ok) {
          return null;
        }
        return result.user;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.organizationId = user.organizationId;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.organizationId = String(token.organizationId ?? "");
      session.user.role = token.role as MembershipRole;
      return session;
    },
  },
});
