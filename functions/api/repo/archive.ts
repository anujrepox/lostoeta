import { handleRepoArchive, type CfContext } from '../../lib/repoApi';

export async function onRequestGet(context: CfContext): Promise<Response> {
  return handleRepoArchive(context.request, context.env);
}
