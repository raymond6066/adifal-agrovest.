import { demonstrationUsers } from "@agrovest/domain";

export const demoPassword = "AgrovestDemo!2026";

export const demoAccounts = demonstrationUsers.map((user) => ({
  email: user.email,
  password: demoPassword,
  role: user.role,
  name: user.fullName,
}));
