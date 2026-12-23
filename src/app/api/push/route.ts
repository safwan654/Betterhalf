import { NextResponse } from "next/server";
import webpush from "web-push";
import { firebaseConfig } from "@/lib/firebase-config";
import { VAPID_PUBLIC_KEY } from "@/lib/vapid";

const PRIVATE_VAPID_KEY = process.env.VAPID_PRIVATE_KEY || "U3VLJLjVIhkMKoLXY_m3uwkJPsBX4KpcWMZYWaYhKJE";

webpush.setVapidDetails("mailto:support@betterhalf.app", VAPID_PUBLIC_KEY, PRIVATE_VAPID_KEY);

const FIELDS = { HUSBAND: "husbandPushSubscription", WIFE: "wifePushSubscription" } as const;

// Read as the signed-in person, so the database rules decide whether they may
async function loadSubscriptions(householdId: string, authorization: string) {
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/households/${encodeURIComponent(householdId)}`
  );
  Object.values(FIELDS).forEach(field => url.searchParams.append("mask.fieldPaths", field));
  const res = await fetch(url, { headers: { Authorization: authorization }, cache: "no-store" });
  if (!res.ok) return { status: res.status, subscriptions: {} as Record<string, webpush.PushSubscription> };

  const fields = (await res.json()).fields ?? {};
  const subscriptions: Record<string, webpush.PushSubscription> = {};
  for (const [person, field] of Object.entries(FIELDS)) {
    const sub = fields[field]?.mapValue?.fields;
    const keys = sub?.keys?.mapValue?.fields;
    if (sub?.endpoint?.stringValue && keys) {
      subscriptions[person] = {
        endpoint: sub.endpoint.stringValue,
        keys: { p256dh: keys.p256dh?.stringValue, auth: keys.auth?.stringValue },
      };
    }
  }
  return { status: 200, subscriptions };
}

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    }

    const { householdId, targetUser, title, body, icon, url } = await request.json();
    if (typeof householdId !== "string" || !["HUSBAND", "WIFE", "BOTH"].includes(targetUser)) {
      return NextResponse.json({ error: "Missing householdId or targetUser" }, { status: 400 });
    }

    const { status, subscriptions } = await loadSubscriptions(householdId, authorization);
    if (status !== 200) {
      return NextResponse.json({ error: "You don't have access to that household." }, { status: status === 404 ? 404 : 403 });
    }

    const targets = (targetUser === "BOTH" ? ["HUSBAND", "WIFE"] : [targetUser]).map(t => subscriptions[t]).filter(Boolean);
    if (targets.length === 0) {
      return NextResponse.json({ message: "No push subscription found" });
    }

    const payload = JSON.stringify({
      title: title || "BetterHalf",
      body: body || "You have a new update",
      icon: icon || "/icon.jpg",
      url: url || "/"
    });
    const results = await Promise.allSettled(targets.map(sub => webpush.sendNotification(sub, payload)));
    if (results.every(r => r.status === "rejected")) {
      console.error("Error sending push notification:", results);
      return NextResponse.json({ error: "Failed to send notification" }, { status: 502 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error sending push notification:", error);
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
  }
}
