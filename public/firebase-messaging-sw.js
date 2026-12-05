importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAX46aabdLBA79TNfXV6ZXczWgsjOaWPtU",
  authDomain: "timetree-c2ec1.firebaseapp.com",
  projectId: "timetree-c2ec1",
  storageBucket: "timetree-c2ec1.firebasestorage.app",
  messagingSenderId: "437007032407",
  appId: "1:437007032407:web:3353dd1fd9de3557058312",
});

const messaging = firebase.messaging();

// バックグラウンド（アプリを閉じている時）でのプッシュ通知受信処理
messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] バックグラウンド受信:", payload);

  const notificationTitle = payload.notification?.title || payload.data?.title || "📅 予定のリマインド";
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || "まもなく予定の時間です。",
    tag: "calendar-reminder",
    renotify: true,
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// 通知をタップしたときにアプリを開く処理
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow("/");
      }
    })
  );
});