import type { Dish } from '../types';

// This is intentionally a browser-only transport. No SDK, API key, or
// model invocation may be imported from here.
async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('The app server is unreachable. Check that the API is running.');
  }

  let payload: any = {};
  try {
    payload = await response.json();
  } catch {
    throw new Error('The app server returned an invalid response.');
  }

  if (!response.ok) {
    throw new Error(typeof payload.error === 'string'
      ? payload.error
      : 'The server could not complete the request.');
  }
  return payload as T;
}

export async function parseMenu(menuText: string): Promise<Dish[]> {
  const response = await postJson<{ dishes: Dish[] }>('/api/parse-menu', { menuText });
  if (!Array.isArray(response.dishes)) {
    throw new Error('The server returned invalid menu data.');
  }
  return response.dishes;
}

export async function generateFoodImage(dish: Dish, style: string): Promise<string> {
  const response = await postJson<{ imageUrl: string }>('/api/generate-image', { dish, style });
  if (typeof response.imageUrl !== 'string' || !response.imageUrl.startsWith('data:image/jpeg;base64,')) {
    throw new Error('The server returned an invalid image.');
  }
  return response.imageUrl;
}
