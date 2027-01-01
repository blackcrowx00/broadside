# Accounts: how they are set up

Accounts and their saves live in the owner's Google Firebase project `broadside-io` (free Spark plan). The game calls it from
`web/js/cloud.js`; `web/cloud-config.js` names the project. An empty `projectId` there turns accounts off everywhere.

- **Sign-in:** Firebase console > Authentication > Sign-in method: Email/Password on. Google on.
  Settings > Authorized domains has `blackcrowx00.github.io`.
- **Google sign-in:** in the Google Cloud console of the same project, under Google Auth Platform > Clients > "Web client (auto created by
  Google Service)", (the one Firebase uses; a second client of one's own does nothing here) "Authorized redirect URIs" needs `https://blackcrowx00.github.io/broadside/`, with the slash at the end. Without it Google
  shows "Error 400: redirect_uri_mismatch". A new address for the game needs a line of its own there.
  Someone who made an account with a password and never confirmed the email, and then uses Google with that email, keeps the account
  and progress, but the password stops working.
- **Saves:** Firestore, one document per account, `saves/{account id}`: `code` (the progress code, CODE-1), `day` and `game`
  (the version that wrote it). Paste `firestore.rules` from this folder into Firestore Database > Rules.
- **Someone asks to be deleted:** they can do it on the Account screen. By hand: delete the account under Authentication > Users,
  and the document with the same id under Firestore Database > saves.
- **Free limits:** past them Firestore refuses until the next day. The game says so and goes on; progress stays on the phone.
- **A shared phone:** signing in to an account without a save, on a phone where somebody has played, asks whose the progress is (ACCT-9).
  What is put aside, there or by "Put back", a code or ACCT-4's question, stays on that phone only (SAFE-3); nothing else goes to the cloud, and `firestore.rules` is as it was. (Since 1.4.40 a save remembers the ids of its last 60 runs, 12 before.) After a sign-out the phone
  remembers the account's id (not the email), so that the same account isn't asked when it comes back.
- **What is kept:** the email, and the game progress. The game never keeps the password; Firebase holds only a scrambled form of it.
