/** Put away for later, and not due back yet. */
export const isSnoozed = ({ snoozed_until: until }: { snoozed_until?: number }, now: number) =>
  until !== undefined && until > now
