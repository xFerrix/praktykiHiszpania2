import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_tournament_key_123!';

// Register
router.post('/register', async (req: AuthRequest, res: Response) => {
  try {
    const { nickname, email, password, role } = req.body;

    if (!nickname || !email || !password) {
      return res.status(400).json({ error: 'Nazwa użytkownika, e-mail i hasło są wymagane.' });
    }

    // Check if email or nickname is taken
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { nickname }
        ]
      }
    });

    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(400).json({ error: 'Podany adres e-mail jest już zajęty.' });
      }
      return res.status(400).json({ error: 'Podana nazwa użytkownika jest już zajęta.' });
    }

    // Hash password
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Default role to 'user' unless specified and valid
    let assignedRole = 'user';
    if (role && ['user', 'organizer', 'admin'].includes(role)) {
      assignedRole = role;
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        nickname,
        email,
        password_hash,
        role: assignedRole
      }
    });

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, nickname: user.nickname, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        email: user.email,
        role: user.role
      }
    });
  } catch (error: any) {
    console.error('Błąd rejestracji:', error);
    return res.status(500).json({ error: 'Wystąpił wewnętrzny błąd serwera podczas rejestracji.' });
  }
});

// Login
router.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail i hasło są wymagane.' });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ error: 'Błędny e-mail lub hasło.' });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Błędny e-mail lub hasło.' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, nickname: user.nickname, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        email: user.email,
        role: user.role
      }
    });
  } catch (error: any) {
    console.error('Błąd logowania:', error);
    return res.status(500).json({ error: 'Wystąpił wewnętrzny błąd serwera podczas logowania.' });
  }
});

// Get current user profile
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Użytkownik nieautoryzowany' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        nickname: true,
        email: true,
        role: true,
        created_at: true,
        tournament_participants: {
          include: {
            tournament: {
              select: {
                id: true,
                name: true,
                game: true,
                status: true,
                date: true
              }
            }
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'Nie znaleziono użytkownika.' });
    }

    return res.json(user);
  } catch (error: any) {
    console.error('Błąd pobierania danych użytkownika:', error);
    return res.status(500).json({ error: 'Wystąpił wewnętrzny błąd serwera.' });
  }
});

export default router;
