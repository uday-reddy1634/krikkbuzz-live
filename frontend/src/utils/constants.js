export const DEFAULT_MATCH_ID = 'demo';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

export const WS_BASE_URL =
  import.meta.env.VITE_WS_URL || 'ws://localhost:5000/ws';

export const MAX_CHAT_LENGTH = 300;
export const CHAT_COOLDOWN_SECONDS = 3;
export const MAX_AI_QUESTION_LENGTH = 300;

export const ROLES = {
  FAN: 'fan',
  ADMIN: 'admin',
};

export const PREDICTION_OPTIONS = [
  {
    value: '0-5',
    label: '0–5 Runs',
    description: 'Tight over — dot balls, singles, or a wicket.',
  },
  {
    value: '6-10',
    label: '6–10 Runs',
    description: 'Balanced over — steady rotation or a boundary.',
  },
  {
    value: '11+',
    label: '11+ Runs',
    description: 'Big over — multiple boundaries or sixes.',
  },
];

export const SUGGESTED_AI_QUESTIONS = [
  'What is the current match situation and run rate?',
  'Who is in a stronger position right now and why?',
  'Summarize the momentum in the last few overs.',
  'How many runs are needed from the remaining overs?',
];
