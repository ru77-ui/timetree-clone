importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

// Service Worker内では環境変数（process.env）が使えないため、
// ご自身のFirebase設定値をここに直接文字列として書き込みます
firebase.initializeApp({
  apiKey: "AIzaSyAX46aabdLBA79TNfXV6ZXczWgsjOaWPtU",
  authDomain: "timetree-c2ec1.firebaseapp.com",
  projectId: "timetree-c2ec1",
  storageBucket: "timetree-c2ec1.firebasestorage.app",
  messagingSenderId: "437007032407",
  appId: "1:437007032407:web:3353dd1fd9de3557058312",
});

const messaging = firebase.messaging();

// バックグラウンドでのプッシュ通知受信処理
messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] バックグラウンドメッセージを受信しました:", payload);
  
  const notificationTitle = payload.notification?.title || "📅 予定のリマインド";
  const notificationOptions = {
    body: payload.notification?.body || "まもなく予定の時間です。",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// 通知をタップしたときにアプリを開く処理
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
// sw.js (サービスワーカー内)
self.addEventListener('push', function(event) {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'TimeTree Clone';
  const options = {
    body: data.body || '明日、予定が入っています！',
    icon: '/icon.png', // アプリのアイコン
    badge: '/badge.png'
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// 通知をタップしたときにアプリを開く処理
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data || '/')
  );
});