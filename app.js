import express from 'express';
import tasksRouter from './routes/tasks.js';

const app = express();
const port = process.env.PORT || 4000;
const host = process.env.HOST || '127.0.0.1';

app.use(express.json());

app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - startedAt;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
});

app.get('/', (req, res) => {
  res.json({
    name: 'Agent-Ready Task API',
    message: 'API is running. Open /api for the endpoint overview.',
    links: {
      api: '/api',
      health: '/api/health',
      tasks: '/api/tasks',
      stats: '/api/tasks/stats/summary',
      agentManifest: '/api/tasks/agent/manifest'
    }
  });
});

app.get('/api/stats/summary', (req, res) => {
  res.redirect(302, '/api/tasks/stats/summary');
});

app.use('/api/tasks', tasksRouter);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'agent-task-api',
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api', (req, res) => {
  res.json({
    name: 'Agent-Ready Task API',
    description: 'Task management API with structured endpoints for human clients and AI agents.',
    endpoints: {
      health: 'GET /api/health',
      tasks: 'GET /api/tasks',
      taskStats: 'GET /api/tasks/stats/summary',
      agentManifest: 'GET /api/tasks/agent/manifest',
      agentRun: 'POST /api/tasks/agent/run'
    }
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `${req.method} ${req.originalUrl} is not a supported endpoint`
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: 'Internal server error',
    message: 'The API could not complete this request.'
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, host, () => {
    console.log(`Agent-ready task API listening on http://${host}:${port}`);
  });
}

export default app;
