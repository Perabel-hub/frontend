export type Session = {
  authenticated: boolean;
  userId: string | null;
  bio?: string | null;
  photo?: string | null;
  nickname?: string | null;
  isAdmin?: boolean;
  /** This server lets the account fill rooms with test bots. */
  testBots?: boolean;
};
