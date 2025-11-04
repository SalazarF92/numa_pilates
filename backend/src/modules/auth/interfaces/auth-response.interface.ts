import { UserRole } from '@prisma/client';

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    studioId: string;
    studioName: string;
    studioSlug: string;
  };
}
