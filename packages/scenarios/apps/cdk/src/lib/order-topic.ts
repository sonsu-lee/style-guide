import { Construct } from 'constructs';

interface TopicOptions {
  // expect: error sonsu-lee(require-readonly-construct-props)
  fifo: boolean;
}

class Topic extends Construct {}

// expect: error sonsu-lee(require-construct-file) -- Belongs in lib/constructs.
export class OrderTopic extends Construct {
  readonly fifo: boolean;

  // expect: error sonsu-lee(require-construct-names) -- The type should be OrderTopicProps.
  constructor(scope: Construct, id: string, props: TopicOptions) {
    super(scope, id);
    this.fifo = props.fifo;
    // expect: error sonsu-lee(require-pascal-case-construct-id)
    new Topic(this, 'order-topic');
  }
}
