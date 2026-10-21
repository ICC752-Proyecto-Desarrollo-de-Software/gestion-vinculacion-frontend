import type { User } from "firebase/auth";

export type StudentStatus = "pending" | "approved" | "rejected";

export interface UpdateStudentStatusPayload {
  status: StudentStatus;
}

/**
 * Contrato para cambiar el estado de un laborante como coordinador.
 * Lo implementan `student-status.api.ts` (backend real) y `student-status.mock.ts` (simulado).
 */
export interface StudentStatusApi {
  /** PATCH /api/auth/student/{email}/status */
  updateStatus(
    user: User,
    email: string,
    status: StudentStatus,
  ): Promise<void>;
}
