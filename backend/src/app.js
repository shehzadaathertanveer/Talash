import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import routes from './routes/index.js';

export const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.clientUrl }));
app.use(express.json({ limit: '1mb' }));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);
