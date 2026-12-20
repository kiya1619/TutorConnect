import type { SessionStatus } from "@prisma/client";

export default function SessionBadge({
  status,
}: {
  status: SessionStatus;
}) {
  const styles = {
    SUBMITTED: "bg-blue-100 text-blue-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    DISPUTED: "bg-amber-100 text-amber-800",
    REJECTED: "bg-red-100 text-red-800",
  };

  return (
    <span className={`badge ${styles[status]}`}>
      {status}
    </span>
  );
}
