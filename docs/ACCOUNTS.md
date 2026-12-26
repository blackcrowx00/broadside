# Accounts: how they are set up

Accounts and their saves live in the owner's Google Firebase project `broadside-io` (free Spark plan). The game calls it from
`web/js/cloud.js`; `web/cloud-config.js` names the project. An empty `projectId` there turns accounts off everywhere.

- **Sign-in:** Firebase console > Authentication > Sign-in method: Email/Password on. Google is on too, for the next version.
  Settings > Authorized domains has `blackcrowx00.github.io`.
- **Saves:** Firestore, one document per account, `saves/{account id}`: `code` (the progress code, CODE-1), `day` and `game`
  (the version that wrote it). Paste `firestore.rules` from this folder into Firestore Database > Rules.
- **Someone asks to be deleted:** they can do it on the Account screen. By hand: delete the account under Authentication > Users,
  and the document with the same id under Firestore Database > saves.
- **Free limits:** past them Firestore refuses until the next day. The game says so and goes on; progress stays on the phone.
- **What is kept:** the email, and the game progress. The game never keeps the password; Firebase holds only a scrambled form of it.
