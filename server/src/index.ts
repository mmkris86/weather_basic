import express from 'express';
import cors from 'cors';
import locationRouter from './routes/location.js';
import weatherRouter from './routes/weather.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json());

app.use('/v1/location', locationRouter);
app.use('/v1/weather', weatherRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
});

app.listen(PORT, () => {
  console.log(`LocalCast server running on http://localhost:${PORT}`);
});

export default app;
