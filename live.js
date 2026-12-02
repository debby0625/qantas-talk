(() => {
  'use strict';

  const { FIREBASE_CONFIG: config, Polls } = window;
  if (!Polls || !config?.databaseURL?.trim() || location.protocol === 'file:') return;

  const sdk = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const printMode = /[?&]print\b/.test(location.search);
  const polls = Polls.list();
  const votes = new Map();
  const manual = text => Polls.setMode(false, text);

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(() => {
        script.remove();
        reject(new Error('Script load timed out'));
      }, 8000);
      script.src = src;
      script.onload = () => {
        clearTimeout(timeout);
        resolve();
      };
      script.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('Script failed to load'));
      };
      document.head.append(script);
    });
  }

  function nickname(value) {
    if (typeof value !== 'string') return '匿名';
    return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, 10)
      .replace(/[\uD800-\uDBFF]$/, '').trim() || '匿名';
  }

  async function renderQr() {
    const slots = Polls.qrSlots();
    if (!slots.length) return;
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js');
    const url = window.VOTE_URL?.trim() || new URL('vote.html', location.href).href;
    for (const slot of slots) {
      const placeholder = slot.innerHTML;
      slot.textContent = '';
      try {
        const code = document.createElement('div');
        code.style.cssText = 'box-sizing:border-box;width:94px;height:94px;padding:8px;background:white';
        slot.append(code);
        new window.QRCode(code, {
          text: url, width: 78, height: 78, correctLevel: window.QRCode.CorrectLevel.M
        });
      } catch {
        slot.innerHTML = placeholder;
      }
    }
  }

  async function start() {
    await loadScript(sdk + 'firebase-app-compat.js');
    await loadScript(sdk + 'firebase-database-compat.js');
    const firebase = window.firebase;
    const db = firebase.initializeApp(config).database();
    const timestamp = firebase.database.ServerValue.TIMESTAMP;
    let connected = false;
    let readable = true;
    let stateWritable = true;
    let stateWrite = 0;
    let joined = 0;

    function showMode() {
      if (!connected) return manual('連線中斷，改為手動計票');
      if (!readable || !stateWritable) return manual('投票資料庫無法存取，改為手動計票');
      Polls.setMode(true);
      for (const { id } of polls) Polls.setVotes(id, votes.get(id) || []);
    }

    function publish(poll) {
      if (!connected || printMode) return;
      const request = ++stateWrite;
      const state = poll
        ? { poll: poll.id, q: poll.q, opts: poll.opts, ts: timestamp }
        : { poll: null, ts: timestamp };
      db.ref('state').set(state).then(() => {
        if (request !== stateWrite || stateWritable) return;
        stateWritable = true;
        showMode();
      }).catch(() => {
        if (request !== stateWrite || !connected) return;
        stateWritable = false;
        showMode();
      });
    }

    function readError() {
      readable = false;
      showMode();
    }

    for (const poll of polls) {
      db.ref('votes/' + poll.id).on('value', snapshot => {
        const entries = [];
        snapshot.forEach(child => {
          const vote = child.val();
          if (!vote || !Number.isInteger(vote.opt) || vote.opt < 0 || vote.opt >= poll.opts.length) return;
          entries.push({ opt: vote.opt, name: nickname(vote.name), t: Number.isFinite(vote.t) ? vote.t : 0 });
        });
        entries.sort((a, b) => a.t - b.t);
        const results = entries.map(({ opt, name }) => ({ opt, name }));
        votes.set(poll.id, results);
        if (connected && readable && stateWritable) Polls.setVotes(poll.id, results);
      }, readError);
    }

    db.ref('presence').on('value', snapshot => {
      joined = snapshot.numChildren();
      if (connected) Polls.setJoined(joined);
    }, readError);

    db.ref('.info/connected').on('value', snapshot => {
      connected = snapshot.val() === true;
      stateWrite++;
      Polls.setJoined(connected ? joined : 0);
      showMode();
      if (connected) publish(Polls.current());
    }, readError);

    if (printMode) return;
    document.addEventListener('slidechange', event => publish(event.detail.poll));
    document.addEventListener('keydown', async event => {
      if (!connected || !event.shiftKey || event.repeat || event.key.toLowerCase() !== 'r') return;
      const poll = Polls.current();
      if (!poll) return;
      event.preventDefault();
      const ref = db.ref('votes/' + poll.id);
      try {
        const snapshot = await ref.once('value');
        if (!connected) return;
        const removals = [];
        snapshot.forEach(child => { removals.push([child.key, null]); });
        if (removals.length) await ref.update(Object.fromEntries(removals));
      } catch {
        window.alert('無法清除本題票數，請確認 Firebase 連線和資料庫規則。');
      }
    });
  }

  renderQr().catch(() => {});
  start().catch(() => manual('即時投票無法載入，改為手動計票'));
})();
