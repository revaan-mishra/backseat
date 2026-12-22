// The banner on a lead's page. It has to agree with the confidence chip beside it,
// which is read from the same verification status.
export function leadNotice(guide, hasPin) {
  if (!guide?.reference) return '';
  if (guide.verification?.status !== 'verified') {
    return 'Reference only. Directions here are from the earlier catalogue and may not be sufficient for a reliable trip.';
  }
  return hasPin
    ? 'Independent guides agree on this one. The entry is short, so check the details when you get there.'
    : 'Independent guides agree on this one, but there is no exact map pin yet.';
}
