import type { User } from "firebase/auth";

import { simulateLatency } from "@/lib/api/mock";
import { createLogger } from "@/lib/api/logger";
import type { StudentStatus, StudentStatusApi } from "./student-status.types";

const logger = createLogger("mock api");

const mockStudentStatusStore = new Map<string, StudentStatus>([
  ["ana.lopez@ufro.cl", "pending"],
  ["carlos.torres@ufro.cl", "pending"],
  ["maria.riquelme@ufro.cl", "approved"],
  ["juan.perez@ufro.cl", "rejected"],
]);

export function createStudentStatusMockApi(): StudentStatusApi {
  return {
    async updateStatus(user: User, email: string, status: StudentStatus) {
      await user.getIdToken();
      logger.debug(`PATCH /auth/student/${email}/status → ${status}`);
      await simulateLatency(400);

      mockStudentStatusStore.set(email.toLowerCase(), status);
    },
  };
}
