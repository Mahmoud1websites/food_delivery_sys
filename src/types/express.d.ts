import type { Role } from "./roles";

declare global {
  namespace Express {
    interface Request {
      user?: { id: number | string; role: Role };
      validated: { params?: any; query?: any };
    }
  }
}
export {};