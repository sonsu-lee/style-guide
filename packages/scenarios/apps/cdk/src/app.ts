import { readFileSync } from 'node:fs';

import { RootConstruct } from 'constructs';

import { OrderQueue } from './lib/constructs/order-queue';

const app = new RootConstruct();
app.node.setContext('policy', readFileSync('policy.json', 'utf8'));
new OrderQueue(app, 'Orders');
