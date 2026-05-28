import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

import authRouter from './routes/auth';
import tournamentsRouter from './routes/tournaments';
import matchesRouter from './routes/matches';

const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:3000', // Allow React frontend dev server
  credentials: true
}));
app.use(express.json());

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/tournaments', tournamentsRouter);
app.use('/api/matches', matchesRouter);

// Health check
app.get('/api', (req: Request, res: Response) => {
  res.json({ message: 'Tournament Manager API is running.' });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Wystąpił nieoczekiwany błąd serwera.' });
});

export default app;
