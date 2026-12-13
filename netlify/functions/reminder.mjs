import push from "web-push";
import { store, validReminder } from "../lib/push.mjs";
export const config = { schedule: "0 * * * *" };
export default async function reminder() {
  const { WAI_ACCESS, VAPID_PUBLIC, VAPID_PRIVATE, VAPID_CONTACT } =
    process.env;
  if (!WAI_ACCESS || !VAPID_PRIVATE) return;
  const item = await store();
  if (!item || !validReminder(item)) return;
  const now = new Date();
  if (!item.days.includes(now.getUTCDay()) || item.hour !== now.getUTCHours())
    return;
  try {
    await push.sendNotification(
      item.subscription,
      JSON.stringify({ text: "Votre rappel WAi RUN" }),
      {
        TTL: 1800,
        vapidDetails: {
          subject: VAPID_CONTACT,
          publicKey: VAPID_PUBLIC,
          privateKey: VAPID_PRIVATE,
        },
      },
    );
  } catch (e) {
    if ([404, 410].includes(e.statusCode)) await store(null);
    else throw Error("Échec Web Push");
  }
}
