// A lost context is a strong signal even if the next visit opens in a new tab.
// An interrupted boot or match is ambiguous, so only trust recent tab evidence.
export function recoveryReason({ failure, boot, back, bye }, now = Date.now()) {
  const recent = (at, limit) => Number.isFinite(at) && at <= now && now - at < limit;
  if (recent(failure?.at, 86400000)) return failure.reason;
  if (!bye && recent(boot, 240000)) return 'startup';
  if (!bye && back && !back.auto && recent(back.at, 240000)) return 'interrupted';
  return null;
}
