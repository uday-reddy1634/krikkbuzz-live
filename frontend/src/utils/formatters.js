/**
 * Determine whether a ball delivery is a wide or no-ball.
 */
export function isIllegalExtra(extra) {
  const code = getExtraShortCode(extra);
  return code === 'WD' || code === 'NB';
}

export function isLegalDelivery(ball) {
  if (!ball) return true;
  if (isIllegalExtra(ball.extra)) return false;
  if (typeof ball.isLegal === 'boolean') return ball.isLegal;
  return true;
}

export function getExtraShortCode(extra) {
  if (!extra) return '';

  const n = String(extra).trim().toLowerCase();

  if (n === 'none') return '';
  if (n === 'wide' || n === 'wd') return 'WD';

  if (n === 'no-ball' || n === 'noball' ||
      n === 'no ball' || n === 'nb') return 'NB';

  if (n.includes('leg') || n === 'lb') return 'LB';
  if (n.includes('bye') || n === 'b') return 'B';

  return '';
}

export function getBallBadge(ball) {
  if (!ball) {
    return { text: '-', variant: 'neutral', legal: true };
  }

  const legal = isLegalDelivery(ball);
  const runs = Number(ball.runs ?? 0);
  const extraCode = getExtraShortCode(ball.extra);

  if (ball.wicket) {
    return {
      text: extraCode && !legal ? `W+${extraCode}` : 'W',
      variant: 'wicket',
      legal,
    };
  }

  if (!legal && extraCode) {
    return {
      text: runs > 0 ? `${runs}${extraCode}` : extraCode,
      variant: 'extra',
      legal: false,
    };
  }

  if (extraCode) {
    return {
      text: runs > 0 ? `${runs}${extraCode}` : extraCode,
      variant: 'neutral',
      legal,
    };
  }

  if (runs === 6) return { text: '6', variant: 'six', legal };
  if (runs === 4) return { text: '4', variant: 'four', legal };
  if (runs === 0) return { text: '•', variant: 'dot', legal };

  return { text: String(runs), variant: 'run', legal };
}

export function formatOvers(overs, balls) {
  if (overs !== undefined && overs !== null && overs !== '') {
    return String(overs);
  }

  if (typeof balls === 'number' && !Number.isNaN(balls)) {
    const completed = Math.floor(balls / 6);
    const rem = balls % 6;
    return `${completed}.${rem}`;
  }

  return '0.0';
}

export function getCurrentRunRate(runs, balls) {
  if (typeof runs !== 'number' ||
      typeof balls !== 'number' || balls <= 0) {
    return '0.00';
  }

  return ((runs / balls) * 6).toFixed(2);
}

export function getRequiredRunRate(match) {
  if (!match || !match.target || !match.totalOvers) return null;

  const remainingRuns = Math.max(
    0, Number(match.target) - Number(match.runs ?? 0)
  );

  const totalBalls = Number(match.totalOvers) * 6;

  const remainingBalls = Math.max(
    0, totalBalls - Number(match.balls ?? 0)
  );

  if (remainingRuns <= 0) return '0.00';
  if (remainingBalls <= 0) return '—';

  return ((remainingRuns / remainingBalls) * 6).toFixed(2);
}

export function formatTimestamp(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getTeamAbbr(teamName) {
  if (!teamName) return 'TBD';

  const cleaned = String(teamName).trim();

  if (cleaned.length <= 3) return cleaned.toUpperCase();

  return cleaned.slice(0, 3).toUpperCase();
}

export function getMessageId(msg) {
  return msg?._id || msg?.id || msg?.messageId || null;
}

export function getBallKey(ball) {
  if (!ball) return '';

  const cycle = ball.matchCycle ?? 0;

  return `${cycle}-${ball.seq}`;
}