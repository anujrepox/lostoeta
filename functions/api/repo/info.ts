import { handleRepoInfo, type CfContext } from '../../lib/repoApi';

export async function onRequestGet(context: CfContext): Promise<Response> {
  return handleRepoInfo(context.request, context.env);
}
