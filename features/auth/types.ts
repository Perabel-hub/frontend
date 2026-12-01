export type Session = {
  authenticated: boolean;
  userId: string | null;
  nickname?: string | null;
  isAdmin?: boolean;
};
