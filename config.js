// ===== 只要改這個檔案 =====
// 1. 到 Firebase 主控台 → 專案設定 → 一般 → 你的應用程式（網頁 </>），把 firebaseConfig 的內容貼進來。
//    一定要有 databaseURL（建立 Realtime Database 之後才會出現）。
// 2. 留空的話，簡報會自動切換成「手動計票模式」（講者按 +／− 輸入舉手人數）。
window.FIREBASE_CONFIG = {
  "apiKey": "AIzaSyAqiBwCU2zs0qt_TEaiOsNDv0Vuq3OlZ7g",
  "authDomain": "qantas-talk.firebaseapp.com",
  "databaseURL": "https://qantas-talk-default-rtdb.asia-southeast1.firebasedatabase.app",
  "projectId": "qantas-talk",
  "storageBucket": "qantas-talk.firebasestorage.app",
  "messagingSenderId": "562053229351",
  "appId": "1:562053229351:web:1eb49579d689f2a058d702"
};

// 選填：投票頁的完整網址。留空時會自動用「簡報網址同一個資料夾的 vote.html」。
// 例如 "https://你的帳號.github.io/qantas-talk/vote.html"
window.VOTE_URL = "";
