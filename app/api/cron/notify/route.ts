import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

export const dynamic = "force-dynamic";

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const adminDb = getFirestore();
const adminMessaging = getMessaging();

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secretQuery = req.nextUrl.searchParams.get("secret");
  const expectedSecret = process.env.CRON_SECRET;

  if (
    !expectedSecret ||
    (authHeader !== `Bearer ${expectedSecret}` &&
      secretQuery !== expectedSecret)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = Timestamp.now();
    const snap = await adminDb
      .collection("events")
      .where("notified", "==", false)
      .where("notifyAt", "<=", now)
      .get();

    let sentCount = 0;
    let skippedCount = 0;

    for (const docSnap of snap.docs) {
      const evt = docSnap.data();

      if (!evt.userId) {
        await docSnap.ref.update({ notified: true });
        skippedCount++;
        continue;
      }

      const userSnap = await adminDb.collection("users").doc(evt.userId).get();
      const fcmToken = userSnap.data()?.fcmToken;

      if (fcmToken) {
        try {
          await adminMessaging.send({
            token: fcmToken,
            notification: {
              title: "⏰ 予定のリマインド",
              body: `「${evt.title ?? "予定"}」の予定が近づいています（${evt.time || evt.date || ""}）`,
            },
            webpush: {
              notification: {
                tag: `event-${docSnap.id}`,
                renotify: true,
              },
            },
          });
          sentCount++;
        } catch (sendErr) {
          console.error(`Failed to send notification for event ${docSnap.id}:`, sendErr);
          skippedCount++;
        }
      } else {
        skippedCount++;
      }

      await docSnap.ref.update({ notified: true });
    }

    return NextResponse.json({
      ok: true,
      checked: snap.size,
      sentCount,
      skippedCount,
    });
  } catch (error: unknown) {
    console.error("Cron notify error:", error);
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}