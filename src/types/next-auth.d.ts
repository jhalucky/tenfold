import type { MembershipRole } from "@/lib/permissions/can";

declare module "next-auth" {
  interface User {
    id: string;
    organizationId: string;
    role: MembershipRole;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      organizationId: string;
      role: MembershipRole;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    organizationId: string;
    role: MembershipRole;
  }
}
