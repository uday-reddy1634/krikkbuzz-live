import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  MessageCircle,
  Send,
  Trash2,
  Lock,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Loader2,
  Clock,
  ArrowDown,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { chatApi } from '../services/api';

import {
  CHAT_COOLDOWN_SECONDS,
  DEFAULT_MATCH_ID,
  MAX_CHAT_LENGTH,
} from '../utils/constants';

import {
  formatTimestamp,
  getMessageId,
} from '../utils/formatters';

import { ListSkeleton } from './Skeletons';

// Dynamic avatar colours
const AVATAR_COLORS = [
  'bg-blue-600 text-white',
  'bg-violet-600 text-white',
  'bg-pink-600 text-white',
  'bg-orange-600 text-white',
  'bg-teal-600 text-white',
  'bg-indigo-600 text-white',
  'bg-cyan-600 text-white',
  'bg-rose-600 text-white',
];

const getInitials = (name) => {
  return (
    String(name || 'Fan')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase() || 'F'
  );
};

const getAvatarColor = (name) => {
  const value = String(name || 'Fan');

  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash =
      (hash * 31 + value.charCodeAt(i)) >>> 0;
  }

  return AVATAR_COLORS[
    hash % AVATAR_COLORS.length
  ];
};

const normalizeId = (value) => {
  if (!value) return '';

  if (typeof value === 'object') {
    return String(
      value._id || value.id || ''
    );
  }

  return String(value);
};

// Reusable avatar component
function Avatar({
  name,
  isSelf = false,
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold shadow-sm ${
        isSelf
          ? 'bg-emerald-600 text-white'
          : getAvatarColor(name)
      }`}
    >
      {getInitials(name)}
    </div>
  );
}

export default function LiveChatPanel({
  matchId = DEFAULT_MATCH_ID,
  messages = [],
  loading = false,
  error = null,
  onRetry,
  onMessageSent,
  onMessageDeleted,
}) {
  const {
    isAuthenticated,
    isAdmin,
    isFan,
    user,
  } = useAuth();

  const toast = useToast();

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [deletingId, setDeletingId] = useState(null);

  const [showScrollButton, setShowScrollButton] =
    useState(false);

  const chatRef = useRef(null);
  const nearBottomRef = useRef(true);
  const sendingRef = useRef(false);
  const deletingRef = useRef(false);

  const canSend = isAuthenticated && isFan;

  const currentUserId = normalizeId(
    user?._id || user?.id || user?.userId
  );

  // Cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return undefined;

    const timer = setTimeout(() => {
      setCooldown((previous) =>
        Math.max(0, previous - 1)
      );
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  // Scroll only inside the chat panel
  const scrollToBottom = (
    behavior = 'smooth'
  ) => {
    const container = chatRef.current;

    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    });

    nearBottomRef.current = true;
    setShowScrollButton(false);
  };

  // Track whether the user is reading older messages
  const handleScroll = () => {
    const container = chatRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    const nearBottom =
      distanceFromBottom < 80;

    nearBottomRef.current = nearBottom;

    setShowScrollButton(!nearBottom);
  };

  const latestMessageId = messages.length
    ? getMessageId(messages[messages.length - 1])
    : null;

  // Automatically follow new messages when near the bottom
  useEffect(() => {
    if (loading || error) return;

    const container = chatRef.current;

    if (!container) return;

    if (nearBottomRef.current) {
      container.scrollTop =
        container.scrollHeight;

      setShowScrollButton(false);
    }
  }, [
    messages.length,
    latestMessageId,
    loading,
    error,
  ]);

  // Reset chat position when changing matches
  useEffect(() => {
    nearBottomRef.current = true;

    setShowScrollButton(false);

    if (chatRef.current) {
      chatRef.current.scrollTop =
        chatRef.current.scrollHeight;
    }
  }, [matchId]);

  // Send message
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !canSend ||
      sendingRef.current ||
      cooldown > 0
    ) {
      return;
    }

    const trimmed = draft.trim();

    if (!trimmed) return;

    if (trimmed.length > MAX_CHAT_LENGTH) {
      setSendError(
        `Message cannot exceed ${MAX_CHAT_LENGTH} characters.`
      );

      return;
    }

    sendingRef.current = true;
    setSending(true);
    setSendError(null);

    try {
      const res = await chatApi.sendMessage({
        matchId,
        message: trimmed,
      });

      const created =
        res?.data || res?.message || res;

      nearBottomRef.current = true;

      if (
        created &&
        typeof created === 'object' &&
        getMessageId(created)
      ) {
        onMessageSent?.(created);
      }

      setDraft('');

      setCooldown(CHAT_COOLDOWN_SECONDS);

      scrollToBottom('auto');
    } catch (err) {
      const msg =
        err.status === 429
          ? `Please wait ${CHAT_COOLDOWN_SECONDS} seconds before sending another message.`
          : err.status === 422 ||
              err.status === 400
            ? err.message ||
              'Message blocked by moderation rules.'
            : err.message ||
              'Failed to send message.';

      setSendError(msg);

      if (err.status === 429) {
        setCooldown(CHAT_COOLDOWN_SECONDS);
      }

      toast.error(msg);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  // Admin message deletion
  const handleDelete = async (msgId) => {
    if (
      !msgId ||
      !isAdmin ||
      deletingRef.current
    ) {
      return;
    }

    deletingRef.current = true;

    setDeletingId(msgId);

    try {
      await chatApi.deleteMessage(msgId);

      onMessageDeleted?.(msgId);

      toast.success('Message deleted.');
    } catch (err) {
      toast.error(
        err.message ||
          'Could not delete message.'
      );
    } finally {
      deletingRef.current = false;

      setDeletingId(null);
    }
  };

  const characterProgress = Math.min(
    100,
    (draft.length / MAX_CHAT_LENGTH) * 100
  );

  return (
    <section
      aria-label="Live fan chat"
      className="card relative flex h-[600px] min-w-0 flex-col overflow-hidden sm:h-[680px]"
    >
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

      {/* Chat header */}
      <div className="shrink-0 border-b border-slate-200 px-4 py-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
              <MessageCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>

            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Live Fan Chat
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Join the match discussion
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1">
            <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {messages.length}
            </span>
          </div>
        </div>

        {/* Community information */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {messages.length}{' '}
            {messages.length === 1
              ? 'message'
              : 'messages'}
          </span>

          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />

            Moderated Community
          </span>
        </div>
      </div>

      {/* Chat messages container */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={chatRef}
          onScroll={handleScroll}
          className="h-full space-y-4 overflow-y-auto overscroll-contain bg-slate-50/50 px-3 py-4 dark:bg-navy-950/30 sm:px-4"
        >
          {/* Loading state */}
          {loading ? (
            <ListSkeleton rows={4} />
          ) : error ? (
            /* Error state */
            <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10">
                <AlertCircle className="h-7 w-7 text-rose-500" />
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chat unavailable
              </h3>

              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {error}
              </p>

              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="btn-secondary !py-2 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />

                  Retry Chat
                </button>
              )}
            </div>
          ) : messages.length === 0 ? (
            /* Empty state */
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10">
                <MessageCircle className="h-8 w-8 text-emerald-500" />
              </div>

              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Start the conversation
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                No fan messages yet. Be the first
                to react to the match!
              </p>
            </div>
          ) : (
            /* Chat messages */
            messages.map((msg, index) => {
              const id = getMessageId(msg);

              const author =
                msg.username ||
                msg.userName ||
                msg.user?.name ||
                msg.name ||
                'Fan';

              const body =
                msg.message || msg.text || '';

              const timestamp = formatTimestamp(
                msg.createdAt || msg.timestamp
              );

              const messageUserId = normalizeId(
                msg.userId ||
                  msg.user?._id ||
                  msg.user?.id
              );

              // Compare IDs instead of usernames
              const isSelf = Boolean(
                isAuthenticated &&
                  currentUserId &&
                  messageUserId &&
                  currentUserId === messageUserId
              );

              const isLatest =
                index === messages.length - 1;

              return (
                <div
                  key={id || `${author}-${index}`}
                  className={`flex items-start gap-2 ${
                    isSelf
                      ? 'flex-row-reverse'
                      : 'flex-row'
                  } ${
                    isLatest
                      ? 'motion-safe:animate-fade-in-up'
                      : ''
                  }`}
                >
                  {/* User avatar */}
                  <Avatar
                    name={author}
                    isSelf={isSelf}
                  />

                  {/* Message content */}
                  <div
                    className={`min-w-0 max-w-[82%] ${
                      isSelf
                        ? 'items-end'
                        : 'items-start'
                    }`}
                  >
                    {/* Username and timestamp */}
                    <div
                      className={`mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 ${
                        isSelf
                          ? 'justify-end'
                          : 'justify-start'
                      }`}
                    >
                      <span
                        className={`min-w-0 break-all text-xs font-bold ${
                          isSelf
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {author}
                      </span>

                      {isSelf && (
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                          You
                        </span>
                      )}

                      {timestamp && (
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {timestamp}
                        </span>
                      )}
                    </div>

                    {/* Message bubble */}
                    <div
                      className={`group relative rounded-2xl border px-3 py-2.5 shadow-sm ${
                        isSelf
                          ? 'rounded-tr-sm border-emerald-500/25 bg-emerald-500/10'
                          : 'rounded-tl-sm border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-800'
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere] dark:text-slate-200">
                        {body}
                      </p>

                      {/* Admin delete button */}
                      {isAdmin && id && (
                        <div className="mt-2 flex justify-end border-t border-slate-200/70 pt-2 dark:border-slate-700">
                          <button
                            type="button"
                            disabled={
                              deletingId !== null
                            }
                            onClick={() =>
                              handleDelete(id)
                            }
                            aria-label={`Delete message from ${author}`}
                            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold text-rose-500 transition-colors hover:bg-rose-500/10 disabled:opacity-50"
                          >
                            {deletingId === id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}

                            {deletingId === id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Scroll to latest messages */}
        {showScrollButton &&
          !loading &&
          !error && (
            <button
              type="button"
              onClick={() =>
                scrollToBottom('smooth')
              }
              className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-emerald-700"
            >
              <ArrowDown className="h-3.5 w-3.5" />

              Latest Messages
            </button>
          )}
      </div>

      {/* Chat composer */}
      <div className="shrink-0 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-navy-900 sm:p-4">
        {!isAuthenticated ? (
          /* Guest view */
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10">
              <Lock className="h-5 w-5 text-emerald-500" />
            </div>

            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Join the conversation
            </h3>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Log in as a fan to share your reactions.
            </p>

            <Link
              to="/login"
              className="mt-3 inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
            >
              Login to Chat
            </Link>
          </div>
        ) : !isFan ? (
          /* Admin view */
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />

            <div>
              <h3 className="text-xs font-bold text-amber-700 dark:text-amber-300">
                Admin Moderation Mode
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                You can moderate and delete fan
                messages directly above.
              </p>
            </div>
          </div>
        ) : (
          /* Fan message composer */
          <form
            onSubmit={handleSubmit}
            className="space-y-3"
          >
            {/* Sending error */}
            {sendError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{sendError}</span>
              </div>
            )}

            {/* Input area */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 transition-colors focus-within:border-emerald-500/50 dark:border-slate-700 dark:bg-navy-950">
              <textarea
                rows={2}
                value={draft}
                maxLength={MAX_CHAT_LENGTH}
                disabled={sending}
                onChange={(event) => {
                  setDraft(event.target.value);

                  if (sendError) {
                    setSendError(null);
                  }
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();

                    handleSubmit(event);
                  }
                }}
                placeholder="Share your reaction to the match..."
                aria-label="Chat message"
                className="w-full resize-none bg-transparent text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-white dark:placeholder:text-slate-500"
              />

              <div className="mt-2 flex items-center justify-between gap-2">
                {/* Character counter */}
                <div className="min-w-0 flex-1">
                  <span
                    className={`font-mono text-[10px] ${
                      draft.length >= MAX_CHAT_LENGTH
                        ? 'font-bold text-rose-500'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {draft.length}/{MAX_CHAT_LENGTH}
                  </span>

                  <div className="mt-1 h-1 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-700">
                    <div
                      className={`h-full rounded-full transition-all ${
                        characterProgress >= 100
                          ? 'bg-rose-500'
                          : characterProgress >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{
                        width: `${characterProgress}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Send button */}
                <button
                  type="submit"
                  disabled={
                    sending ||
                    cooldown > 0 ||
                    !draft.trim()
                  }
                  aria-label="Send message"
                  className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />

                      Sending
                    </>
                  ) : cooldown > 0 ? (
                    <>
                      <Clock className="h-4 w-4" />

                      {cooldown}s
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />

                      Send
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Cooldown and keyboard instructions */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />

                {cooldown > 0
                  ? `Wait ${cooldown}s`
                  : `${CHAT_COOLDOWN_SECONDS}s message cooldown`}
              </span>

              <span>
                Enter to send · Shift+Enter for new line
              </span>
            </div>
          </form>
        )}

        {/* Moderation footer */}
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />

          Keep the conversation respectful
        </div>
      </div>
    </section>
  );
}