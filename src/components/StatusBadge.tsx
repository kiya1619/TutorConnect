import type { TutorStatus } from "@prisma/client";

export default function StatusBadge({
  status,
}: {
  status: TutorStatus;
}) {
  const styles = {
    PENDING: "bg-amber-100 text-amber-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    REJECTED: "bg-red-100 text-red-800",
  };

  return (
    <span className={`badge ${styles[status]}`}>
      {status}
    </span>
  );
}
