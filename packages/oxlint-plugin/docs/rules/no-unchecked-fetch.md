# no-unchecked-fetch

Report reading a `fetch` response body after a response that was never checked for an error status.

## Rule details

`fetch` resolves for HTTP error responses. A 404 or 500 response still has a body, so `response.json()` can succeed with an error payload and the caller cannot tell that the request failed. The rule reports a body read (`json`, `text`, `arrayBuffer`, `blob`, `bytes`, `formData`) in two cases: the response was assigned from `await fetch(...)` and no `if` test checked its `ok` or `status` first, or the body is read directly from the `fetch` call. Calls to `globalThis.fetch(...)` are treated the same way.

Examples of code that this rule reports:

```ts
async function load() {
  const response = await fetch('/api/orders');
  return response.json();
}

async function load() {
  const response = await fetch('/api/orders');
  if (response) return response.json();
  throw new Error('No response');
}

async function load() {
  return (await fetch('/api/orders')).json();
}
```

Examples of code that this rule allows:

```ts
const response = await fetch('/api/orders');
if (!response.ok) throw new Error('Could not load orders');
return response.json();
```

```ts
const response = await fetch('/api/orders');
if (response.status !== 200) throw new Error('Could not load orders');
return response.text();
```

The rule has no options or autofix. Store the response and check `response.ok` or `response.status` before consuming the body.

## What the rule cannot see

- It recognizes `fetch(...)` and `globalThis.fetch(...)`. It does not recognize `window.fetch(...)`, `self.fetch(...)`, an alias of `fetch`, or a custom wrapper.
- It does not follow a response into a `.then()` callback, such as `fetch(url).then((response) => response.json())`, or through `response.clone()`.
- It follows responses assigned directly from `fetch` in the same scope. It does not follow a response passed to a helper, stored on an object, or returned before the body read.
- It tracks a `=` reassignment beside the declaration. A reassignment inside a branch or a nested function, a conditional that may select a new response, and an alias of the response are not tracked.
- Checking an alias does not clear the original binding, and checking the original does not clear an alias. Check the binding whose body is read.
- It recognizes checks in an `if` test. A check inside a callback or lambda in the condition does not count, because the callback may not run.
- A check in a variable or a custom predicate does not count.
- It does not report a response that is returned or passed on without a body read; the caller may check it.
- It reports by body-reader method name. A custom object with a `json` method is not reported unless it comes from a tracked `fetch` response.
- It does not verify that the check handles the failure branch. `if (response.ok) { ... }` with no `else` is treated as checked.
