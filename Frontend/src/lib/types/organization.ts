export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';
  createdAt: string;
}

export interface Member {
  memberId: string;
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'SALES' | 'VIEWER';
  joinedAt: string;
  user: {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
  };
}

export interface Invite {
  id: string;
  email: string;
  role: Member['role'];
  expiresAt: string;
  createdAt: string;
}