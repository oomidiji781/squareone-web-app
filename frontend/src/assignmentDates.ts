export function overdueDays(dueDate: string, status: string): number {
  if (!dueDate || status === "Completed") return 0;

  const now = new Date();
  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const due = Date.parse(`${dueDate}T00:00:00Z`);

  if (!Number.isFinite(due)) return 0;

  return Math.max(0, Math.floor((today - due) / 86400000));
}
