import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { initDatabase } from './db/database.js';
import { apiRouter } from './routes/api.js';

dotenv.config({ path: '../.env' });
dotenv.config();

const PORT = Number(process.env.PORT || 4000);
const DB_PATH = process.env.DATABASE_PATH || './data/aeris.db';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

initDatabase(DB_PATH);

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRouter);

app.listen(PORT, () => {
  console.log(`AERIS AI backend listening on http://localhost:${PORT}`);
});
