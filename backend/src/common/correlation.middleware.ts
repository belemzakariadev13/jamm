import { v4 as uuidv4 } from 'uuid';
import { Request, Response, NextFunction } from 'express';

export function correlationMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers['x-request-id'] as string | undefined;
  const id = header || uuidv4();
  res.setHeader('X-Request-Id', id);
  (req as any).correlationId = id;
  next();
}
