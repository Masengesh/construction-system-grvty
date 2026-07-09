export default function StatusBadge({ status }) {
  const styles = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-green-50 text-green-700 border-green-200',
    rejected: 'bg-red-50 text-red-600 border-red-200',
  };

  const labels = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
  };

  const dots = {
    pending: 'bg-amber-400',
    approved: 'bg-green-500',
    rejected: 'bg-red-500',
  };

  const s = status?.toLowerCase() || 'pending';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-bold uppercase tracking-wide ${styles[s] || styles.pending}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dots[s] || dots.pending}`} />
      {labels[s] || status}
    </span>
  );
}
