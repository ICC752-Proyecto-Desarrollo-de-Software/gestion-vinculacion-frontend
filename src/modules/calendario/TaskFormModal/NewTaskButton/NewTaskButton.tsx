import { ReactNode } from "react";
import "./NewTaskButton.css";

/* ------------------------------------------------------------------ *
 *  Button (lives anywhere on your page, outside the calendar)         *
 * ------------------------------------------------------------------ */
export default function NewTaskButton({
  onClick,
  children = "New task",
}: {
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button type="button" className="task-new" onClick={onClick}>
      <span aria-hidden="true">+</span>
      {children}
    </button>
  );
}
