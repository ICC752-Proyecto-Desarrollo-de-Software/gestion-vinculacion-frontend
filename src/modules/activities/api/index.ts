import { USE_MOCK } from "@/lib/api/config";
import { activitiesHttpApi } from "./activities.api";
import { createActivitiesMockApi } from "./activities.mock";
import type { ActivitiesApi } from "./activities.types";

/**
 * API de actividades.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const activitiesApi: ActivitiesApi = USE_MOCK ? createActivitiesMockApi() : activitiesHttpApi;

export type {
  ActivitiesApi,
  AssignedActivity,
  CreateActivityOptions,
  ListActivitiesOptions,
  NewActivity,
} from "./activities.types";
