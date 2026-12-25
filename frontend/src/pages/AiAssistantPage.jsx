import { useEffect, useRef, useState } from 'react';

import {
  AlertCircle,
  Bot,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Info,
  Copy,
  Check,
  Trash2,
  UserRound,
  ShieldCheck,
  Clock,
  MessageSquare,
  ArrowUpRight,
  RefreshCw,
  Volume2,
  VolumeX,
  Square,
} from 'lucide-react';

import { useToast } from '../context/ToastContext';
import { aiApi } from '../services/api';

import {
  DEFAULT_MATCH_ID,
  MAX_AI_QUESTION_LENGTH,
  SUGGESTED_AI_QUESTIONS,
} from '../utils/constants';
// Browser text-to-speech
function speakText(text, onError) {
  if (!text || !text.trim()) return;

  if (!('speechSynthesis' in window)) {
    onError?.('Voice narration is not supported in this browser.');
    return;
  }

  try {
    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = 'en-IN';
    speech.rate = 1;
    speech.pitch = 1;
    speech.volume = 1;

    const voices = window.speechSynthesis.getVoices();

    const indianVoice = voices.find(
      (voice) => voice.lang.toLowerCase() === 'en-in'
    );

    if (indianVoice) {
      speech.voice = indianVoice;
    }

    speech.onerror = (event) => {
      if (
        event.error !== 'canceled' &&
        event.error !== 'interrupted'
      ) {
        onError?.('Unable to play narration. Try the Listen button.');
      }
    };

    window.speechSynthesis.speak(speech);

  } catch {
    onError?.('Unable to play voice narration.');
  }
}
// Extract response text from the backend
function extractText(payload, preferredKeys = []) {
  if (typeof payload === 'string') {
    return payload;
  }

  if (!payload || typeof payload !== 'object') {
    return '';
  }

  for (const key of preferredKeys) {
    if (
      typeof payload[key] === 'string' &&
      payload[key].trim()
    ) {
      return payload[key];
    }
  }

  if (payload.data) {
    return extractText(payload.data, preferredKeys);
  }

  return '';
}

// Handle AI API errors
function getAiErrorMessage(err) {
  if (err.status === 429) {
    return 'AI rate limit reached. You can make 5 requests per minute per IP. Please wait before trying again.';
  }

  if (err.status === 503) {
    return 'AI Assistant is temporarily unavailable. Please try again shortly.';
  }

  return (
    err.message ||
    'Unable to get a response from the AI Assistant.'
  );
}

// Format response timestamp
function formatTime(value) {
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Reusable copy button
function CopyButton({ text }) {
  const toast = useToast();

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;

    const timer = setTimeout(() => {
      setCopied(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);

      setCopied(true);

      toast.success('Response copied.');
    } catch {
      toast.error('Unable to copy response.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy AI response"
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-200 hover:text-emerald-600 dark:text-slate-400 dark:hover:bg-navy-800 dark:hover:text-emerald-400"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}

      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
function ListenButton({ text }) {
  const toast = useToast();

  return (
    <button
      type="button"
      onClick={() => speakText(text, toast.error)}
      aria-label="Listen to AI response"
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
    >
      <Volume2 className="h-4 w-4" />

      Listen
    </button>
  );
}
// Reusable error component
function ErrorMessage({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-600 dark:text-rose-400"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

      <span>{message}</span>
    </div>
  );
}

// Reusable AI generation card
function AiActionCard({
  title,
  description,
  icon: Icon,
  color,
  background,
  accent,
  buttonClass,
  buttonLabel,
  loadingLabel,
  emptyMessage,
  result,
  loading,
  error,
  generatedAt,
  disabled,
  onGenerate,
}) {
  return (
    <section className="card relative flex min-w-0 flex-col overflow-hidden p-4 sm:p-6">

      {/* Gradient accent */}
      <div
        className={`absolute inset-x-0 top-0 h-1 ${accent}`}
      />

      {/* Card header */}
      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${background}`}
        >
          <Icon className={`h-6 w-6 ${color}`} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {title}
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      {/* AI label */}
      <div className="mt-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${background} ${color}`}
        >
          <Sparkles className="h-3 w-3" />

          AI Generated
        </span>
      </div>

      {/* Generated content */}
      <div className="mt-4 flex-1 space-y-3">

        {loading ? (
          <div
            role="status"
            className="flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-navy-900"
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full ${background}`}
            >
              <Loader2
                className={`h-6 w-6 animate-spin ${color}`}
              />
            </div>

            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {loadingLabel}
            </p>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Analyzing the latest match information...
            </p>
          </div>
        ) : (
          <>
            <ErrorMessage message={error} />

            {result ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-navy-900">

                <div className="mb-3 flex items-center gap-2">
                  <Bot className={`h-4 w-4 ${color}`} />

                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    AI Match Analysis
                  </span>
                </div>

                <div className="max-h-[320px] overflow-y-auto">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere] dark:text-slate-100">
                    {result}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">

                  {generatedAt && (
                    <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" />

                      Generated at {formatTime(generatedAt)}
                    </span>
                  )}

                  <div className="flex items-center gap-2">

                    <ListenButton text={result} />

                    <CopyButton text={result} />

                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[150px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-5 text-center dark:border-slate-700">

                <Icon className="mb-3 h-8 w-8 text-slate-400" />

                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Ready to generate
                </p>

                <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {emptyMessage}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Generate button */}
      <button
        type="button"
        onClick={onGenerate}
        disabled={disabled}
        className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${buttonClass}`}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />

            {loadingLabel}
          </>
        ) : (
          <>
            {result ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}

            {result ? 'Regenerate' : buttonLabel}

            <ArrowUpRight className="h-4 w-4" />
          </>
        )}
      </button>
    </section>
  );
}

export default function AiAssistantPage() {
  const toast = useToast();
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const voiceEnabledRef = useRef(false);

  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      window.speechSynthesis?.cancel();
    };
  }, []);

  const toggleVoice = () => {
    if (!('speechSynthesis' in window)) {
      toast.error('Voice narration is not supported.');
      return;
    }

    const enabled = !voiceEnabledRef.current;

    voiceEnabledRef.current = enabled;

    setVoiceEnabled(enabled);

    if (enabled) {
      speakText('Voice commentary enabled.', toast.error);
    } else {
      window.speechSynthesis.cancel();
      toast.info('Voice commentary disabled.');
    }
  };

  const speakIfEnabled = (text) => {
    if (mountedRef.current && voiceEnabledRef.current) {
      speakText(text, toast.error);
    }
  };
  // Commentary states
  const [commentary, setCommentary] = useState(null);

  const [commentaryLoading, setCommentaryLoading] =
    useState(false);

  const [commentaryError, setCommentaryError] =
    useState(null);

  const [commentaryTime, setCommentaryTime] =
    useState(null);

  // Summary states
  const [summary, setSummary] = useState(null);

  const [summaryLoading, setSummaryLoading] =
    useState(false);

  const [summaryError, setSummaryError] =
    useState(null);

  const [summaryTime, setSummaryTime] =
    useState(null);

  // AI conversation states
  const [question, setQuestion] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  useEffect(() => {
  return () => {
    const recognition = recognitionRef.current;

    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.onstart = null;

      recognition.abort();

      recognitionRef.current = null;
    }
  };
}, []);

  const [asking, setAsking] = useState(false);

  const [askError, setAskError] = useState(null);

  const [conversation, setConversation] = useState([]);

  const [failedQuestion, setFailedQuestion] =
    useState('');

  // References
  const chatRef = useRef(null);

  const requestRef = useRef(false);

  const messageIdRef = useRef(0);

  // Prevent simultaneous AI requests
  const isBusy =
    commentaryLoading ||
    summaryLoading ||
    asking;

  // Scroll inside chat when new messages arrive
  useEffect(() => {
    const container = chatRef.current;

    if (!container) return;

    container.scrollTop = container.scrollHeight;
  }, [conversation, asking]);

  // Generate AI commentary
  const handleGenerateCommentary = async () => {
    if (requestRef.current) return;

    requestRef.current = true;

    setCommentaryLoading(true);
    setCommentaryError(null);

    try {
      const res = await aiApi.getCommentary(
        DEFAULT_MATCH_ID
      );

      const text = extractText(res, [
        'commentary',
        'text',
        'content',
        'message',
      ]);

      if (!text.trim()) {
        throw new Error(
          'No commentary text was returned by the backend.'
        );
      }

      setCommentary(text);
      setCommentaryTime(Date.now());
      speakIfEnabled(text);

      toast.success('AI commentary generated.');
    } catch (err) {
      const msg = getAiErrorMessage(err);

      setCommentaryError(msg);

      toast.error(msg);
    } finally {
      requestRef.current = false;

      setCommentaryLoading(false);
    }
  };

  // Generate match summary
  const handleGenerateSummary = async () => {
    if (requestRef.current) return;

    requestRef.current = true;

    setSummaryLoading(true);
    setSummaryError(null);

    try {
      const res = await aiApi.getSummary(
        DEFAULT_MATCH_ID
      );

      const text = extractText(res, [
        'summary',
        'text',
        'content',
        'message',
      ]);

      if (!text.trim()) {
        throw new Error(
          'No summary text was returned by the backend.'
        );
      }

      setSummary(text);
      setSummaryTime(Date.now());
      speakIfEnabled(text);
      toast.success('Match summary generated.');
    } catch (err) {
      const msg = getAiErrorMessage(err);

      setSummaryError(msg);

      toast.error(msg);
    } finally {
      requestRef.current = false;

      setSummaryLoading(false);
    }
  };

  // Submit match question
  const submitQuestion = async (
    rawQuestion,
    retry = false
  ) => {
    if (requestRef.current) return;

    const trimmed = String(
      rawQuestion || ''
    ).trim();

    if (!trimmed) return;

    if (trimmed.length > MAX_AI_QUESTION_LENGTH) {
      setAskError(
        `Question cannot exceed ${MAX_AI_QUESTION_LENGTH} characters.`
      );

      return;
    }

    requestRef.current = true;

    setAsking(true);
    setAskError(null);
    setFailedQuestion('');

    // Avoid duplicate user messages when retrying
    if (!retry) {
      const userEntry = {
        id: `user-${++messageIdRef.current}`,
        role: 'user',
        text: trimmed,
        timestamp: Date.now(),
      };

      setConversation((previous) => [
        ...previous,
        userEntry,
      ]);

      setQuestion('');
    }

    try {
      const res = await aiApi.ask(
        DEFAULT_MATCH_ID,
        trimmed
      );

      const answer = extractText(res, [
        'answer',
        'response',
        'reply',
        'text',
        'content',
      ]);

      if (!answer.trim()) {
        throw new Error(
          'No answer text was returned by the backend.'
        );
      }

      const assistantEntry = {
        id: `assistant-${++messageIdRef.current}`,
        role: 'assistant',
        text: answer,
        timestamp: Date.now(),
      };

      setConversation((previous) => [
        ...previous,
        assistantEntry,
      ]);
      speakIfEnabled(answer);
    } catch (err) {
      const msg = getAiErrorMessage(err);

      setAskError(msg);
      setFailedQuestion(trimmed);

      toast.error(msg);
    } finally {
      requestRef.current = false;

      setAsking(false);
    }
  };
  const handleVoiceQuestion = () => {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    toast.error('Voice input is not supported. Try Chrome.');
    return;
  }

  if (recognitionRef.current) {
    recognitionRef.current.stop();
    return;
  }

  window.speechSynthesis?.cancel();

  const recognition = new SpeechRecognition();

  recognition.lang = 'en-IN';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognitionRef.current = recognition;

  recognition.onstart = () => {
    setListening(true);
    toast.info('Listening to your question...');
  };

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;

    setQuestion(text.slice(0, MAX_AI_QUESTION_LENGTH));

    toast.success('Voice question captured.');
  };

  recognition.onerror = (event) => {
    setListening(false);

    if (event.error === 'not-allowed') {
      toast.error('Please allow microphone permission.');
    } else if (event.error !== 'aborted') {
      toast.error('Could not recognize your voice.');
    }
  };

  recognition.onend = () => {
    setListening(false);
    recognitionRef.current = null;
  };

  try {
    recognition.start();
  } catch {
    recognitionRef.current = null;
    setListening(false);
    toast.error('Unable to start microphone.');
  }
};
  // Handle form submission
  const handleFormSubmit = (event) => {
    event.preventDefault();

    submitQuestion(question);
  };

  // Clear conversation
  const handleClearChat = () => {
    if (asking) return;

    setConversation([]);
    setQuestion('');
    setAskError(null);
    setFailedQuestion('');

    toast.success('Conversation cleared.');
  };

  const characterProgress = Math.min(
    100,
    (question.length / MAX_AI_QUESTION_LENGTH) * 100
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">

      {/* AI Assistant hero */}
      <section className="card relative mb-6 overflow-hidden p-5 sm:p-8">

        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-sky-400 to-violet-500" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-5">

          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 sm:h-20 sm:w-20">

              <Bot className="h-8 w-8 text-emerald-500 sm:h-10 sm:w-10" />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                AI Cricket Assistant
              </h1>

              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Your intelligent match companion
              </p>

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">

                <Sparkles className="h-3.5 w-3.5" />

                Powered by Google Gemini
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-navy-900">

            <ShieldCheck className="h-5 w-5 text-emerald-500" />

            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Secure AI Integration
              </p>

              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                Backend-powered responses
              </p>
            </div>
          </div>
        </div>
      </section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">

  <div className="flex items-center gap-3">

    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">

      <Volume2 className="h-5 w-5 text-emerald-500" />

    </div>

    <div>

      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
        AI Voice Commentary
      </h2>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Listen to generated match commentary and AI answers.
      </p>

    </div>

  </div>

  <div className="flex flex-wrap items-center gap-2">

    <button
      type="button"
      aria-pressed={voiceEnabled}
      onClick={toggleVoice}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
        voiceEnabled
          ? 'bg-emerald-600 text-white'
          : 'bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300'
      }`}
    >

      {voiceEnabled ? (
        <Volume2 className="h-4 w-4" />
      ) : (
        <VolumeX className="h-4 w-4" />
      )}

      {voiceEnabled ? 'Voice On' : 'Voice Off'}

    </button>

    <button
      type="button"
      onClick={() => window.speechSynthesis?.cancel()}
      className="btn-secondary text-xs"
    >

      <Square className="h-3.5 w-3.5" />

      Stop Audio

    </button>

  </div>

</div>
      {/* AI information */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">

        <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-500" />

        <div>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            About the AI Assistant
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Responses use the latest available backend
            match information at the time of each request.
            AI requests are limited to{' '}

            <strong className="text-slate-700 dark:text-slate-300">
              5 requests per minute per IP.
            </strong>

            {' '}Generated responses may become outdated
            as the match progresses.
          </p>
        </div>
      </div>

      {/* AI Commentary and Summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">

        <AiActionCard
          title="AI Commentary"
          description="Understand the latest deliveries and match situation with contextual AI analysis."
          icon={Mic}
          color="text-emerald-600 dark:text-emerald-400"
          background="bg-emerald-500/10"
          accent="bg-gradient-to-r from-emerald-500 to-teal-400"
          buttonClass="bg-emerald-600 hover:bg-emerald-700"
          buttonLabel="Generate AI Commentary"
          loadingLabel="Generating commentary..."
          emptyMessage="Request fresh commentary based on the latest match events."
          result={commentary}
          loading={commentaryLoading}
          error={commentaryError}
          generatedAt={commentaryTime}
          disabled={isBusy}
          onGenerate={handleGenerateCommentary}
        />

        <AiActionCard
          title="Match Summary"
          description="Discover important match moments, scoring trends, wickets and run rates."
          icon={FileText}
          color="text-sky-600 dark:text-sky-400"
          background="bg-sky-500/10"
          accent="bg-gradient-to-r from-sky-500 to-violet-400"
          buttonClass="bg-sky-600 hover:bg-sky-700"
          buttonLabel="Generate Match Summary"
          loadingLabel="Analyzing match..."
          emptyMessage="Generate a concise overview of the current match situation."
          result={summary}
          loading={summaryLoading}
          error={summaryError}
          generatedAt={summaryTime}
          disabled={isBusy}
          onGenerate={handleGenerateSummary}
        />
      </div>

      {/* Ask the Match */}
      <section className="card relative overflow-hidden">

        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

        {/* Chat header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10">

              <MessageSquare className="h-6 w-6 text-emerald-500" />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Ask the Match
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Get AI-powered cricket insights
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClearChat}
            disabled={
              asking || conversation.length === 0
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-400"
          >
            <Trash2 className="h-4 w-4" />

            Clear Chat
          </button>
        </div>

        {/* Conversation area */}
        <div
          ref={chatRef}
          className="h-[380px] space-y-5 overflow-y-auto overscroll-contain bg-slate-50/50 p-3 dark:bg-navy-950/30 sm:h-[460px] sm:p-6"
        >

          {/* Welcome message */}
          <div className="flex items-start gap-3">

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">

              <Bot className="h-5 w-5 text-emerald-500" />
            </div>

            <div className="min-w-0 max-w-[85%]">

              <p className="mb-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                AI Cricket Assistant
              </p>

              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-navy-800">

                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Welcome, cricket fan! 🏏
                </p>

                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  I'm your AI match assistant.
                  Ask me about the current score,
                  wickets, run rates, innings or
                  the match situation.
                </p>

                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Each question is answered using
                  available match information.
                </p>
              </div>
            </div>
          </div>

          {/* Conversation messages */}
          {conversation.map((item) => {
            const isUser = item.role === 'user';

            return (
              <div
                key={item.id}
                className={`flex items-start gap-3 motion-safe:animate-fade-in-up ${
                  isUser ? 'flex-row-reverse' : ''
                }`}
              >

                {/* Avatar */}
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
                    isUser
                      ? 'bg-emerald-600 text-white'
                      : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-500'
                  }`}
                >
                  {isUser ? (
                    <UserRound className="h-5 w-5" />
                  ) : (
                    <Bot className="h-5 w-5" />
                  )}
                </div>

                {/* Message */}
                <div className="min-w-0 max-w-[85%]">

                  <div
                    className={`mb-2 flex flex-wrap items-center gap-2 ${
                      isUser ? 'justify-end' : ''
                    }`}
                  >
                    <span
                      className={`text-xs font-bold ${
                        isUser
                          ? 'text-slate-700 dark:text-slate-300'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isUser
                        ? 'You'
                        : 'AI Assistant'}
                    </span>

                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {formatTime(item.timestamp)}
                    </span>
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-3 shadow-sm ${
                      isUser
                        ? 'rounded-tr-sm bg-emerald-600 text-white'
                        : 'rounded-tl-sm border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-navy-800 dark:text-slate-100'
                    }`}
                  >

                    {!isUser && (
                      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">

                        <Sparkles className="h-3 w-3" />

                        AI Generated
                      </div>
                    )}

                    <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                      {item.text}
                    </p>

                    {!isUser && (
                      <div className="mt-3 flex justify-end border-t border-slate-200 pt-2 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                          <ListenButton text={item.text} />
                          <CopyButton text={item.text} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* AI thinking animation */}
          {asking && (
            <div
              role="status"
              className="flex items-start gap-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">

                <Bot className="h-5 w-5 text-emerald-500" />
              </div>

              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-navy-800">

                <div className="flex items-center gap-3">

                  <div className="flex items-center gap-1">

                    {[0, 1, 2].map((index) => (
                      <span
                        key={index}
                        className="h-2 w-2 rounded-full bg-emerald-500 motion-safe:animate-bounce"
                        style={{
                          animationDelay: `${index * 150}ms`,
                        }}
                      />
                    ))}
                  </div>

                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Analyzing match...
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Suggested questions */}
        <div className="border-t border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">

          <p className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">

            <Sparkles className="h-4 w-4 text-emerald-500" />

            Suggested Questions
          </p>

          <div className="flex flex-wrap gap-2">

            {SUGGESTED_AI_QUESTIONS.map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    submitQuestion(suggestion)
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-300 dark:hover:text-emerald-400"
                >
                  {suggestion}

                  <ArrowUpRight className="h-3 w-3" />
                </button>
              )
            )}
          </div>
        </div>

        {/* Question composer */}
        <form
          onSubmit={handleFormSubmit}
          className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900 sm:p-5"
        >

          {/* Error and retry */}
          {askError && (
            <div className="mb-3 space-y-2">

              <ErrorMessage message={askError} />

              {failedQuestion && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    submitQuestion(
                      failedQuestion,
                      true
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-emerald-500/40 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" />

                  Retry Question
                </button>
              )}
            </div>
          )}

          {/* Input container */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 transition-colors focus-within:border-emerald-500/50 dark:border-slate-700 dark:bg-navy-950">

            <textarea
              rows={2}
              value={question}
              maxLength={MAX_AI_QUESTION_LENGTH}
              onChange={(event) => {
                setQuestion(event.target.value);
              }}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();

                  submitQuestion(question);
                }
              }}
              placeholder="Ask anything about the current match..."
              aria-label="Ask AI about the match"
              className="w-full resize-none bg-transparent text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
            />

            <div className="mt-3 flex items-center justify-between gap-3">

              {/* Character counter */}
              <div className="min-w-0 flex-1">

                <span
                  className={`font-mono text-[11px] ${
                    question.length >=
                    MAX_AI_QUESTION_LENGTH
                      ? 'font-bold text-rose-500'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {question.length}/
                  {MAX_AI_QUESTION_LENGTH}
                </span>

                <div className="mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">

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
              <button
  type="button"
  onClick={handleVoiceQuestion}
  disabled={isBusy}
  aria-pressed={listening}
  aria-label={listening ? 'Stop listening' : 'Ask using voice'}
  className={`flex shrink-0 items-center justify-center
    rounded-xl px-3 py-3 transition-colors ${
      listening
        ? 'bg-rose-600 text-white animate-pulse'
        : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
    }`}
>
  {listening ? (
    <MicOff className="h-5 w-5" />
  ) : (
    <Mic className="h-5 w-5" />
  )}
</button>
              {/* Send button */}
              <button
                type="submit"
                disabled={
                  isBusy || !question.trim()
                }
                aria-label="Send question to AI"
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-sm"
              >
                {asking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />

                    Thinking...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />

                    Ask AI
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Keyboard instructions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">

            <span>
              Enter to send · Shift+Enter for new line
            </span>

            <span className="flex items-center gap-1.5">

              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />

              Match-related questions only
            </span>
          </div>
        </form>
      </section>

      {/* AI disclaimer */}
      <div className="mt-5 flex items-start justify-center gap-2 px-3 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">

        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />

        <p>
          AI-generated responses may contain mistakes.
          Refer to the live scoreboard for the latest
          official simulator data.
        </p>
      </div>
    </div>
  );
}