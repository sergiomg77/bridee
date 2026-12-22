import { Request, Response, NextFunction } from 'express';
import { auth } from './auth';

// For public read routes: a visitor without a token goes through as a guest (req.user stays undefined).
// A request that does send a token is checked exactly like auth(), so a bad or expired token still gets 401.
export async function optionalAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.headers.authorization) {
    next();
    return;
  }
  await auth(req, res, next);
}
