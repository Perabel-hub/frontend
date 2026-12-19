export type Session = {
  authenticated: boolean;
  userId: string | null;
  photo?: string | null;
  nickname?: string | null;
  isAdmin?: boolean;
};
