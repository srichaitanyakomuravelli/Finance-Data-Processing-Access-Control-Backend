import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authenticate } from './middleware/auth.js';
import { requireRole } from './middleware/rbac.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import recordRoutes from './routes/records.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();

app.use(cors());
app.use(express.json());

// Health check (public)
app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Public routes
app.use('/api/auth', authRoutes);

// Protected routes — require valid JWT for all routes below
//app.use('/api', authenticate);
app.use('/api/auth', authRoutes);

// Apply auth ONLY to protected routes
app.use('/api/users', authenticate, userRoutes);
app.use('/api/records', authenticate, recordRoutes);
app.use('/api/dashboard', authenticate, dashboardRoutes);

// Register new user — admin only (separate from public /auth/register)
app.post('/api/users', requireRole('admin'));

app.use('/api/users', userRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 handler
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Finance Dashboard API running at http://localhost:${PORT}`);
});
