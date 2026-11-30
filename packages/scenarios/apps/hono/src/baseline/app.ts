import { Hono } from 'hono';

const app = new Hono();

app.use(async (_context, next) => {
  await next();
});

app.get('/', (context) => context.text('ok'));

app.get('/async', async (context) => {
  context.header('x-handler', 'async');
  return context.text('ok');
});

export default app;
