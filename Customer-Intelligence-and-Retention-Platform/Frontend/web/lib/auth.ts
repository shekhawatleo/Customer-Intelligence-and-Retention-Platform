export type Role = "admin" | "manager" | "analyst";
export type User = { name: string; role: Role };

export const DEMO_USERS: Record<Role, User> = {
  admin: { name: "Alex Morgan", role: "admin" },
  manager: { name: "Priya Shah", role: "manager" },
  analyst: { name: "Sam Rivera", role: "analyst" },
};

const SESSION_KEY = "churn-demo-role";

export function saveSession(role: Role) {
  sessionStorage.setItem(SESSION_KEY, role);
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  const role = sessionStorage.getItem(SESSION_KEY);
  if (role === "admin" || role === "manager" || role === "analyst") return DEMO_USERS[role];
  return null;
}

export function isLoggedIn() {
  return getUser() !== null;
}

