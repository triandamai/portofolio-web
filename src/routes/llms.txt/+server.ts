import type { RequestHandler } from './$types';
import { buildKnowledgeBaseResponse } from '$lib/server/knowledge-base';

export const GET: RequestHandler = async ({ url }) => {
  return buildKnowledgeBaseResponse(url.origin);
};
