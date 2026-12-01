import "express-async-errors";
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import masterDataRoutes from './routes/masterData.js';
import jobRoutes from './routes/jobs.js';
import reportRoutes from './routes/reports.js';
import { getDatabaseStatus } from './config/db.js';
import { errorHandler } from './middleware/error.js';

const app = express();
const port = process.env.PORT || 5000;

app.use(helmet());

const allowedOrigins = new Set([
  'https://digitaljobcard.camarctoolings.com',
  'http://localhost:5173',
  'https://localhost:5173',
  'https://localhost',
  'capacitor://localhost',

  ...(process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
]);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked origin: ${origin}`));
  }
}));

app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.get('/api/health', async (req, res) => {
  const database = await getDatabaseStatus();
  res.status(database.ok ? 200 : 503).json({
    ok: database.ok,
    app: 'Digital Job Card System',
    database,
    checkedAt: new Date().toISOString()
  });
});
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/master', masterDataRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/reports', reportRoutes);
app.use(errorHandler);

app.listen(port, '0.0.0.0', async () => {
  const database = await getDatabaseStatus();
  console.log(`Server running on http://localhost:${port}`);
  console.log(`Mobile access: http://192.168.1.44:${port}`);
  console.log(`Database ${database.status}${database.ok ? ` (${database.latencyMs}ms)` : `: ${database.error}`}`);
});