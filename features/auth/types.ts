export type Session = { authenticated: boolean; userId: string | null };
export type Credentials = { id: string; password: string };
export type AuthAction = "login" | "signup" | "logout";
