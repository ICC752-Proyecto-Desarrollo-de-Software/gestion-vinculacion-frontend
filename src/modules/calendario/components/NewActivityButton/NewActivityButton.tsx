import { ReactNode } from "react";
import "./NewActivityButton.css";

/* ------------------------------------------------------------------ *
 *  Button (lives anywhere on your page, outside the calendar)         *
 * ------------------------------------------------------------------ */
export default function NewActivityButton({
  onClick,
  children = "New activity",
}: {
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button type="button" className="activity-new" onClick={onClick}>
      <span aria-hidden="true">+</span>
      {children}
    </button>
  );
}
