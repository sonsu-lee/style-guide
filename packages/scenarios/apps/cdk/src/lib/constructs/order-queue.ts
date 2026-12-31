import { Construct } from 'constructs';

class Queue extends Construct {}

export class OrderQueue extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    new Queue(this, 'Queue');
    // expect: warning sonsu-lee(no-parent-construct-scope) -- Lands outside OrderQueue.
    new Queue(scope, 'DeadLetterQueue');
  }
}
