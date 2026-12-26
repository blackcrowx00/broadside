// Accounts and the cloud save (ACCT rules).
export const account = {
  sendAfterSec: 3, // ACCT-3: how long after a change it is sent
  retrySec: 60, retryMostSec: 3600, // ACCT-3: the wait after the cloud failed; twice as long each time, up to the most
  fullWaitSec: 4 * 3600, // ACCT-3: after the day's free limit is reached
  passwordMin: 8, // letters in a new password
};
