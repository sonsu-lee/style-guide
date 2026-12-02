import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/posts/$postId')({
  beforeLoad: () => ({ postId: '1' }),
  loader: () => null,
});
