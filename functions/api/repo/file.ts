import { handleRepoFile, type CfContext } from '../../lib/repoApi';

export async function onRequestGet(context: CfContext): Promise<Response> {
  return handleRepoFile(context.request, context.env);
}
