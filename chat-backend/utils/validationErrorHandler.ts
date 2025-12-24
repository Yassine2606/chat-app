import { Response } from 'express';

export const handleValidationError = (res: Response, errors: Record<string, string>) => {
  res.status(400).json({ errors });
};

export const handleError = (res: Response, message: string, status: number = 500) => {
  res.status(status).json({ error: message });
};
