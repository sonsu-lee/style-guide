export async function loadOrder(): Promise<unknown> {
  const response = await fetch('https://orders.example.com/active');
  // expect: warning sonsu-lee(no-unchecked-fetch) -- An error response still resolves and its body is read.
  const body: unknown = await response.json();
  return body;
}

export async function loadOrderDirectly(): Promise<unknown> {
  // expect: warning sonsu-lee(no-unchecked-fetch) -- The response is never stored, so its status cannot be checked.
  const body: unknown = await (await fetch('https://orders.example.com/active')).json();
  return body;
}

export async function loadCheckedOrder(): Promise<unknown> {
  const response = await fetch('https://orders.example.com/active');
  if (!response.ok) throw new Error('Could not load active orders');
  const body: unknown = await response.json();
  return body;
}
