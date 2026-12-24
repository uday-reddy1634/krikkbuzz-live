import { Radio } from 'lucide-react';
import { DEFAULT_MATCH_ID } from '../utils/constants';
import { useMatchSocket } from '../hooks/useMatchSocket';
import ScoreCard from '../components/ScoreCard';
import RecentDeliveries from '../components/RecentDeliveries';
import CommentaryFeed from '../components/CommentaryFeed';
import LiveChatPanel from '../components/LiveChatPanel';
import EmptyState from '../components/EmptyState';
import { ListSkeleton, ScoreCardSkeleton } from '../components/Skeletons';

export default function LiveMatchPage() {
  const {
    match,
    matches,
    balls,
    messages,
    loading,
    chatLoading,
    error,
    chatError,
    connectionStatus,
    lastUpdated,
    refreshAll,
    refreshChat,
    reconnect,
    addLocalChatMessage,
    removeLocalChatMessage,
  } = useMatchSocket(DEFAULT_MATCH_ID, { includeChat: true });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Page header strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            <Radio className="h-5 w-5 text-emerald-500" />
            Live Match Center
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Real-time scores, ball-by-ball replay, and live fan chat powered by native WebSockets.
          </p>
        </div>

        {matches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {matches.map((m) => (
              <span
                key={m.matchId}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {m.team1} vs {m.team2}
              </span>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <ScoreCardSkeleton />
            <ListSkeleton rows={5} />
          </div>
          <div className="lg:col-span-4">
            <ListSkeleton rows={6} />
          </div>
        </div>
      ) : error && !match ? (
        <EmptyState
          variant="error"
          title="Unable to Load Live Match"
          description={error}
          actionLabel="Retry Connection"
          onAction={refreshAll}
        />
      ) : !match ? (
        <EmptyState
          title="No Active Match Found"
          description="The backend did not return a match snapshot for demo yet."
          actionLabel="Check Again"
          onAction={refreshAll}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left main column */}
          <div className="space-y-6 lg:col-span-8">
            <ScoreCard
              match={match}
              connectionStatus={connectionStatus}
              onRefresh={refreshAll}
              onReconnect={reconnect}
              lastUpdated={lastUpdated}
            />
            <RecentDeliveries balls={balls} />
            <CommentaryFeed balls={balls} />
          </div>

          {/* Right live chat column */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-20">
              <LiveChatPanel
                matchId={DEFAULT_MATCH_ID}
                messages={messages}
                loading={chatLoading}
                error={chatError}
                onRetry={refreshChat}
                onMessageSent={addLocalChatMessage}
                onMessageDeleted={removeLocalChatMessage}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
