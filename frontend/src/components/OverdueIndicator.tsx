import { overdueDays } from "../assignmentDates";

type Props = {
  dueDate: string;
  status: string;
};

export default function OverdueIndicator({ dueDate, status }: Props) {
  const days = overdueDays(dueDate, status);

  if (days === 0) return null;

  return (
    <span className="assignment-overdue-indicator">
      Overdue: {days} {days === 1 ? "day" : "days"}
    </span>
  );
}
