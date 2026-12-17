import type { Request, Response, NextFunction } from "express";
import { authService } from "../modules/auth/auth.service";

type AuthedUser = Awaited<ReturnType<typeof authService.verifyAccessToken>>;

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthedUser;
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    req.user = await authService.verifyAccessToken(req.headers.authorization?.split(" ")[1] ?? "");
    next();
  } catch (error) {
    next(error);
  }
}
