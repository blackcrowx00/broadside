// Where accounts and their saves live (docs/ACCOUNTS.md). Neither value is a secret: they only name the project, and
// every copy of the game holds them. The rules in docs/firestore.rules keep each save to its own account.
// An empty projectId turns accounts off.
export const CLOUD = Object.freeze({ projectId: 'broadside-io', apiKey: 'AIzaSyB98bYyxFhlGkLNAtTXzvQA3--LpKQA3Dk' });
