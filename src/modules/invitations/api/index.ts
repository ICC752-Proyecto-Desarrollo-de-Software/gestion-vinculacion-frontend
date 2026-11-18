import { USE_MOCK } from "@/lib/api/config";

import { invitationsHttpApi } from "./invitations.api";
import { createInvitationsMockApi } from "./invitations.mock";
import type { InvitationsApi } from "./invitations.types";

/**
 * API de invitaciones directas.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const invitationsApi: InvitationsApi = USE_MOCK
  ? createInvitationsMockApi()
  : invitationsHttpApi;

export type {
  CreateInvitationsInput,
  Invitation,
  InvitationAnswer,
  InvitationsApi,
  InvitationStatus,
  InvitedTarget,
} from "./invitations.types";
