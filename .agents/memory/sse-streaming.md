---
name: SSE streaming endpoints — no generated hooks
description: Chat sendMessage/regenerate use SSE; use raw fetch + ReadableStream on client, NOT Orval React Query hooks
---

**Rule:** For SSE streaming endpoints (like character chat sendMessage and regenerateMessage), do NOT use the generated Orval React Query hooks on the client. Use raw `fetch` + `ReadableStream`.

**Why:** Orval cannot generate typed hooks for `text/event-stream` responses. The generated mutation hook would not handle streaming. The correct pattern is a manual fetch loop.

**How to apply:**
```typescript
const response = await fetch(`${import.meta.env.BASE_URL}api/conversations/${id}/messages`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ content }),
});
const reader = response.body!.getReader();
const decoder = new TextDecoder();
let buffer = '';
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split('\n');
  buffer = lines.pop() ?? '';
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.slice(6));
      if (data.content) { /* append chunk */ }
      if (data.done) { /* finalize */ }
    }
  }
}
```

Always prepend `import.meta.env.BASE_URL` to API paths (BASE_URL includes trailing slash).
