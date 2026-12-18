export function needsBackupConsent(
  previousAccount: string | null,
  account: string,
  consent?: { from: string; to: string },
) {
  return Boolean(previousAccount && previousAccount !== account
    && (consent?.from !== previousAccount || consent.to !== account));
}
