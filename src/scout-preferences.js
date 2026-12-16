const SCOUT_PREFERENCES = {
  version: 2,
  roles: [
    { id: 'developer', label: 'Tech / dev' },
    { id: 'creator', label: 'Content creator' },
    { id: 'designer', label: 'Designer' },
    { id: 'operator', label: 'Ops / marketing' },
    { id: 'expert', label: 'Industry expert' },
    { id: 'exploring', label: 'Still exploring' }
  ],
  interests: [
    { id: 'digital-products', label: 'Digital products' },
    { id: 'content-ip', label: 'Content / IP' },
    { id: 'tools-apps', label: 'Tools / apps' },
    { id: 'services', label: 'Services' },
    { id: 'open', label: 'Show me anything' }
  ],
  feedbackReasons: [
    { id: 'not_interested', label: 'Not interested' },
    { id: 'not_skilled', label: 'Not my skill set' },
    { id: 'too_much_work', label: 'Too much work' },
    { id: 'too_risky', label: 'Too risky' }
  ]
};

const RECENT_EVIDENCE_MAX_AGE_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

function optionLabel(group, id) {
  return SCOUT_PREFERENCES[group].find((option) => option.id === id)?.label || id;
}

function feedbackPenalty(opportunity, feedback = []) {
  return feedback.reduce((penalty, item) => {
    const exactLeadPenalty = item.opportunityId === opportunity.id ? 8 : 0;
    if (item.reason === 'not_interested') {
      const overlap = (item.interests || []).some((interest) => opportunity.interests?.includes(interest));
      return penalty + exactLeadPenalty + (overlap ? 3 : 0);
    }
    if (item.reason === 'not_skilled') {
      const overlap = (item.roles || []).some((role) => opportunity.roles?.includes(role));
      return penalty + exactLeadPenalty + (overlap ? 2 : 0);
    }
    if (item.reason === 'too_much_work') {
      return penalty + exactLeadPenalty + Math.max(1, opportunity.effortLevel || 2);
    }
    if (item.reason === 'too_risky') {
      return penalty + exactLeadPenalty + Math.max(1, opportunity.riskLevel || 2);
    }
    return penalty;
  }, 0);
}

function scoreOpportunity(opportunity, preferences = {}, feedback = []) {
  const roleMatch = Boolean(preferences.role && opportunity.roles?.includes(preferences.role));
  const selectedInterests = preferences.interests || [];
  const open = selectedInterests.includes('open');
  const interestMatches = open
    ? []
    : selectedInterests.filter((interest) => opportunity.interests?.includes(interest));
  return (roleMatch ? 3 : 0) + (interestMatches.length * 2) - feedbackPenalty(opportunity, feedback);
}

function evidenceFreshness(opportunity, now = new Date()) {
  if (opportunity.evidenceSources === undefined) return 0;
  if (!Array.isArray(opportunity.evidenceSources)) throw new TypeError('evidenceSources 必须是数组');
  const nowMs = new Date(now).getTime();
  if (!Number.isFinite(nowMs)) throw new TypeError('now 必须是有效日期');
  const urls = new Set();
  let latest = 0;
  for (const source of opportunity.evidenceSources) {
    let url;
    try {
      url = new URL(source?.url);
    } catch {
      throw new TypeError('证据来源 url 必须是有效的 http(s) URL');
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new TypeError('证据来源 url 必须是有效的 http(s) URL');
    }
    if (urls.has(url.href)) throw new TypeError('证据来源 url 不得重复');
    urls.add(url.href);
    const dateParts = typeof source.observedAt === 'string'
      && source.observedAt.match(/^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/);
    if (!dateParts) {
      throw new TypeError('证据来源 observedAt 必须是 ISO 日期');
    }
    const [, year, month, day] = dateParts.map(Number);
    if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) {
      throw new TypeError('证据来源 observedAt 必须是有效日期');
    }
    const observedAt = Date.parse(source.observedAt);
    if (!Number.isFinite(observedAt)) throw new TypeError('证据来源 observedAt 必须是有效日期');
    if (observedAt > nowMs) throw new TypeError('证据来源 observedAt 不能晚于当前时间');
    if (nowMs - observedAt <= RECENT_EVIDENCE_MAX_AGE_DAYS * DAY_MS) latest = Math.max(latest, observedAt);
  }
  return latest;
}

function rankOpportunities(opportunities, preferences = {}, feedback = [], now = new Date()) {
  return opportunities
    .map((opportunity, index) => ({
      opportunity,
      index,
      score: scoreOpportunity(opportunity, preferences, feedback),
      freshness: evidenceFreshness(opportunity, now)
    }))
    .sort((a, b) => b.score - a.score || b.freshness - a.freshness || a.index - b.index)
    .map(({ opportunity }) => opportunity);
}

function explainOpportunityFit(opportunity, preferences = {}) {
  if (preferences.skipped) return 'Exploration pick · learning your taste';
  const reasons = [];
  if (preferences.role && opportunity.roles?.includes(preferences.role)) {
    reasons.push(optionLabel('roles', preferences.role));
  }
  const interests = (preferences.interests || [])
    .filter((interest) => interest !== 'open' && opportunity.interests?.includes(interest))
    .map((interest) => optionLabel('interests', interest).toLowerCase());
  if (interests.length) reasons.push(interests.join(' + '));
  if (!reasons.length) return 'Adjacent pick · exploring your fit';
  return `Matched: ${reasons.join(' · ')}`;
}

function canBeginScouting({ hasPet, hasPreferences, setupVisible, preferencesVisible } = {}) {
  return Boolean(hasPet && hasPreferences && !setupVisible && !preferencesVisible);
}

const api = {
  SCOUT_PREFERENCES,
  feedbackPenalty,
  scoreOpportunity,
  evidenceFreshness,
  rankOpportunities,
  explainOpportunityFit,
  canBeginScouting
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.SCOUT_PREFERENCE_API = api;
