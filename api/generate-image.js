import { handleApi } from '../server/ai-api.mjs';

export default async function handler(request, response) {
  return handleApi(request, response, '/api/generate-image');
}
