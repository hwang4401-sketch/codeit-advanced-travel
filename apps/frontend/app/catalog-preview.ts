import 'server-only';
import { catalogMode, createPreviewReader, teamRegions } from '../../../packages/shared/team-list.js';
export { teamRegions };
export function isTeamPreview() { return catalogMode(process.env)==='team-preview'; }
export function previewReader() {
  if (!isTeamPreview()) throw new Error('Team preview is disabled');
  return createPreviewReader({endpoint:process.env.NORI_TEAM_GRAPHQL_URL ?? '',fetchImpl:fetch});
}
