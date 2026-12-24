import { Link } from 'react-router-dom';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export default function EmptyState({
  icon,
  title = 'No data available',
  description = '',
  variant = 'neutral',
  actionLabel,
  onAction,
  actionTo,
}) {
  const Icon = icon || (variant === 'error' ? AlertTriangle : Inbox);
  const badgeClasses =
    variant === 'error'
      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';

  return (
    <div className="card flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border ${badgeClasses}`}>
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-secondary mt-5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          {actionLabel}
        </button>
      )}
      {actionLabel && actionTo && !onAction && (
        <Link to={actionTo} className="btn-primary mt-5 text-xs">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
