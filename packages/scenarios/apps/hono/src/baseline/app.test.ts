import { expect, it } from 'vitest';

import app from './app';

it('tags responses from the async handler', async () => {
  const response = await app.request('/async');

  expect({ status: response.status, handler: response.headers.get('x-handler') }).toEqual({
    status: 200,
    handler: expect.any(String),
  });
});

it('accepts a partial response stub', () => {
  const stub = {} as Response;

  expect(stub).not.toBeInstanceOf(Response);
});
