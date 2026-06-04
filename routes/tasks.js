import express from 'express';
const router = express.Router();

const allowedStatuses = ['open', 'in-progress', 'blocked', 'done'];
const allowedPriorities = ['low', 'medium', 'high', 'urgent'];

let tasks = [
  {
    id: 'task-1',
    title: 'Write API documentation',
    description: 'Create clear docs for the agent-ready task API.',
    status: 'open',
    assignee: 'agent',
    dueDate: '2026-06-10',
    tags: ['docs', 'portfolio'],
    metadata: { priority: 'high', category: 'documentation' },
    comments: [
      {
        id: 'comment-1',
        author: 'system',
        body: 'Seed task created for API demonstration.',
        createdAt: '2026-06-04T00:00:00.000Z'
      }
    ],
    activity: [
      {
        id: 'event-1',
        type: 'created',
        message: 'Task created',
        createdAt: '2026-06-04T00:00:00.000Z'
      }
    ],
    createdAt: '2026-06-04T00:00:00.000Z',
    updatedAt: '2026-06-04T00:00:00.000Z'
  }
];

const createId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

const getPriority = (task) => task.metadata?.priority || 'medium';

const normalizeText = (value) => String(value || '').trim();

const addActivity = (task, type, message) => {
  task.activity.unshift({
    id: createId('event'),
    type,
    message,
    createdAt: now()
  });
};

const validateTaskPayload = (payload, { partial = false } = {}) => {
  const errors = [];

  if (!partial || payload.title !== undefined) {
    if (!normalizeText(payload.title)) errors.push('title is required');
  }

  if (payload.status !== undefined && !allowedStatuses.includes(payload.status)) {
    errors.push(`status must be one of: ${allowedStatuses.join(', ')}`);
  }

  if (payload.dueDate !== undefined && payload.dueDate !== null && Number.isNaN(Date.parse(payload.dueDate))) {
    errors.push('dueDate must be a valid date string');
  }

  if (payload.metadata?.priority !== undefined && !allowedPriorities.includes(payload.metadata.priority)) {
    errors.push(`metadata.priority must be one of: ${allowedPriorities.join(', ')}`);
  }

  if (payload.tags !== undefined && !Array.isArray(payload.tags)) {
    errors.push('tags must be an array of strings');
  }

  return errors;
};

const buildTask = (payload) => {
  const createdAt = now();
  const task = {
    id: createId('task'),
    title: normalizeText(payload.title),
    description: normalizeText(payload.description),
    status: payload.status || 'open',
    assignee: normalizeText(payload.assignee) || 'unassigned',
    dueDate: payload.dueDate || null,
    tags: Array.isArray(payload.tags) ? payload.tags.map(normalizeText).filter(Boolean) : [],
    metadata: {
      priority: payload.metadata?.priority || 'medium',
      category: payload.metadata?.category || 'general',
      ...(payload.metadata || {})
    },
    comments: [],
    activity: [],
    createdAt,
    updatedAt: createdAt
  };

  addActivity(task, 'created', 'Task created');
  return task;
};

const parseInstruction = (instruction) => {
  const text = normalizeText(instruction);
  const lower = text.toLowerCase();

  const status = allowedStatuses.find((candidate) => lower.includes(candidate)) || 'open';
  const priority = allowedPriorities.find((candidate) => lower.includes(candidate)) || 'medium';
  const dueMatch = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const assigneeMatch = text.match(/(?:assign(?:ed)? to|assignee:)\s+([a-z0-9 _-]+?)(?:\s+(?:due|for|by)\b|$)/i);

  return {
    title: text.length > 80 ? `${text.slice(0, 77)}...` : text,
    description: `Generated from agent instruction: ${text}`,
    status,
    assignee: assigneeMatch ? normalizeText(assigneeMatch[1]) : 'agent',
    dueDate: dueMatch ? dueMatch[1] : null,
    tags: ['agent-created'],
    metadata: {
      priority,
      category: 'agent-workflow',
      source: 'agent-run'
    }
  };
};

router.get('/', (req, res) => {
  const { status, assignee, priority, tag, search, sort = 'createdAt', order = 'desc' } = req.query;

  let result = [...tasks];

  if (status) result = result.filter((task) => task.status === status);
  if (assignee) result = result.filter((task) => task.assignee.toLowerCase() === String(assignee).toLowerCase());
  if (priority) result = result.filter((task) => getPriority(task) === priority);
  if (tag) result = result.filter((task) => task.tags.includes(tag));
  if (search) {
    const needle = String(search).toLowerCase();
    result = result.filter((task) => (
      task.title.toLowerCase().includes(needle)
      || task.description.toLowerCase().includes(needle)
      || task.tags.some((item) => item.toLowerCase().includes(needle))
    ));
  }

  result.sort((a, b) => {
    const left = a[sort] || a.metadata?.[sort] || '';
    const right = b[sort] || b.metadata?.[sort] || '';
    const direction = order === 'asc' ? 1 : -1;
    return String(left).localeCompare(String(right)) * direction;
  });

  res.json({
    count: result.length,
    filters: { status, assignee, priority, tag, search, sort, order },
    tasks: result
  });
});

router.get('/stats/summary', (req, res) => {
  const byStatus = allowedStatuses.reduce((acc, status) => {
    acc[status] = tasks.filter((task) => task.status === status).length;
    return acc;
  }, {});

  const byPriority = allowedPriorities.reduce((acc, priority) => {
    acc[priority] = tasks.filter((task) => getPriority(task) === priority).length;
    return acc;
  }, {});

  res.json({
    total: tasks.length,
    byStatus,
    byPriority,
    openWork: tasks.filter((task) => task.status !== 'done').length,
    generatedAt: now()
  });
});

router.get('/agent/manifest', (req, res) => {
  res.json({
    name: 'agent-task-api',
    description: 'Agent-readable manifest for creating, searching, updating, and summarizing tasks.',
    tools: [
      {
        name: 'list_tasks',
        method: 'GET',
        path: '/api/tasks',
        description: 'List tasks with optional filters: status, assignee, priority, tag, search.'
      },
      {
        name: 'create_task',
        method: 'POST',
        path: '/api/tasks',
        required: ['title'],
        description: 'Create a task with status, assignee, due date, tags, and metadata.'
      },
      {
        name: 'update_task',
        method: 'PATCH',
        path: '/api/tasks/{id}',
        description: 'Update task fields while preserving comments and activity.'
      },
      {
        name: 'summarize_tasks',
        method: 'GET',
        path: '/api/tasks/stats/summary',
        description: 'Return task counts by status and priority.'
      }
    ],
    schema: {
      status: allowedStatuses,
      priority: allowedPriorities,
      task: {
        id: 'string',
        title: 'string',
        description: 'string',
        status: 'open | in-progress | blocked | done',
        assignee: 'string',
        dueDate: 'YYYY-MM-DD | null',
        tags: ['string'],
        metadata: { priority: 'low | medium | high | urgent', category: 'string' }
      }
    }
  });
});

router.post('/agent/run', (req, res) => {
  const instruction = normalizeText(req.body.instruction);
  if (!instruction) return res.status(400).json({ error: 'Instruction is required' });

  const draft = parseInstruction(instruction);
  const execute = req.body.execute === true;

  if (!execute) {
    return res.json({
      mode: 'plan',
      message: 'Agent instruction parsed. Send execute=true to create the task.',
      suggestedAction: {
        action: 'create_task',
        endpoint: 'POST /api/tasks',
        payload: draft
      }
    });
  }

  const task = buildTask(draft);
  tasks.push(task);

  res.status(201).json({
    mode: 'execute',
    message: 'Agent instruction executed and task created.',
    task
  });
});

router.get('/:id', (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found', id: req.params.id });
  res.json({ task });
});

router.post('/', (req, res) => {
  const errors = validateTaskPayload(req.body);
  if (errors.length) return res.status(400).json({ error: 'Invalid task payload', details: errors });

  const task = buildTask(req.body);
  tasks.push(task);
  res.status(201).json({ task });
});

router.patch('/:id', (req, res) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Task not found', id: req.params.id });

  const errors = validateTaskPayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: 'Invalid task payload', details: errors });

  const current = tasks[index];
  const nextTask = {
    ...current,
    title: req.body.title !== undefined ? normalizeText(req.body.title) : current.title,
    description: req.body.description !== undefined ? normalizeText(req.body.description) : current.description,
    status: req.body.status ?? current.status,
    assignee: req.body.assignee !== undefined ? normalizeText(req.body.assignee) : current.assignee,
    dueDate: req.body.dueDate !== undefined ? req.body.dueDate : current.dueDate,
    tags: req.body.tags !== undefined ? req.body.tags.map(normalizeText).filter(Boolean) : current.tags,
    metadata: req.body.metadata !== undefined ? { ...current.metadata, ...req.body.metadata } : current.metadata,
    updatedAt: now()
  };

  addActivity(nextTask, 'updated', 'Task updated');
  tasks[index] = nextTask;

  res.json({ task: tasks[index] });
});

router.put('/:id', (req, res) => {
  req.method = 'PATCH';
  router.handle(req, res);
});

router.delete('/:id', (req, res) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Task not found', id: req.params.id });

  const removed = tasks.splice(index, 1)[0];
  res.json({ task: removed });
});

router.post('/:id/comments', (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found', id: req.params.id });

  const body = normalizeText(req.body.body);
  if (!body) return res.status(400).json({ error: 'Comment body is required' });

  const comment = {
    id: createId('comment'),
    author: normalizeText(req.body.author) || 'anonymous',
    body,
    createdAt: now()
  };

  task.comments.unshift(comment);
  task.updatedAt = now();
  addActivity(task, 'commented', `Comment added by ${comment.author}`);

  res.status(201).json({ comment, task });
});

export default router;
