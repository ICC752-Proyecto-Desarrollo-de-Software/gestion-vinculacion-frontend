import { X } from "lucide-react";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./InviteLaborantes.module.css";

interface SelectedChipsProps {
  selectedItems: StaffProfileResponse[];
  onRemove: (email: string) => void;
}

function displayName(laborante: StaffProfileResponse): string {
  const name = `${laborante.user_name ?? ""} ${laborante.user_lastname ?? ""}`.trim();
  return name || laborante.user_email;
}

export function SelectedChips({ selectedItems, onRemove }: SelectedChipsProps) {
  return (
    <>
      {selectedItems.map((laborante) => (
        <span key={laborante.user_email} className={styles.inv__chip}>
          <span className={styles.inv__chipLabel}>{displayName(laborante)}</span>
          <button
            type="button"
            className={styles.inv__chipRemove}
            aria-label={`Quitar a ${displayName(laborante)}`}
            onClick={() => onRemove(laborante.user_email)}
          >
            <X size={12} aria-hidden />
          </button>
        </span>
      ))}
    </>
  );
}
