import type { User } from "firebase/auth";

import { request } from "@/lib/api/http";
import type { StudentStatus, StudentStatusApi } from "./student-status.types";

export const studentStatusHttpApi: StudentStatusApi = {
  async updateStatus(user: User, email: string, status: StudentStatus) {
    await request(`/auth/student/${encodeURIComponent(email)}/status`, {
      user,
      method: "PATCH",
      body: { status },
      errorMessages: {
        403: "No tienes permisos para cambiar el estado del laborante.",
        404: "No se encontró el laborante indicado.",
      },
      fallbackMessage: "No se pudo actualizar el estado del laborante",
    });
  },
};
