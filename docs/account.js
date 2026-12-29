(() => {
  'use strict';
  const frame = document.querySelector('iframe');
  const button = document.querySelector('#account');
  const status = document.querySelector('#status');
  const message = text => { status.textContent = text; };
  const start = () => {
    if (frame) frame.src = frame.dataset.src;
    else updateCard();
  };
  if (!window.arcadeConfig || location.protocol === 'file:') return start();

  // Guest gameplay never needs the Google SDK.
  try { if (frame && !localStorage.getItem('midnight-account')) return start(); }
  catch { if (frame) return start(); }
  const sdk = 'https://www.gstatic.com/firebasejs/13.5.1/';
  async function connect() {
    const [app, auth, db] = await Promise.all([
      import(sdk + 'firebase-app.js'), import(sdk + 'firebase-auth.js'),
      import(sdk + 'firebase-firestore-lite.js')
    ]);
    const client = app.initializeApp(arcadeConfig);
    const session = auth.getAuth(client);
    await session.authStateReady();
    const user = session.currentUser;
    if (button) {
      button.hidden = false;
      button.textContent = user ? 'Sign out' : 'Sign in with Google';
      button.onclick = async () => {
        button.disabled = true;
        try {
          if (user) await auth.signOut(session);
          else await auth.signInWithPopup(session, new auth.GoogleAuthProvider());
          location.reload();
        } catch {
          button.disabled = false;
          message(user ? 'Sign-out failed. Try again.' : 'Sign-in canceled or unavailable. You can keep playing as a guest.');
        }
      };
    }
    if (!user) {
      localStorage.removeItem('midnight-account');
      if (button) message(CC.Save.blocked ? 'Browser storage blocked · Progress may be lost.' :
        'Play as a guest on this browser or sign in to sync across devices.');
      return start();
    }
    localStorage.setItem('midnight-account', '1');
    message('Loading save…');
    const ref = db.doc(db.getFirestore(client), 'chompChums', user.uid);
    const key = 'midnight-pending-' + user.uid;
    const remote = (await Promise.race([
      db.getDoc(ref), new Promise((_, reject) => setTimeout(reject, 10000))
    ])).data();
    let revision = remote?.revision || null;
    const pending = JSON.parse(localStorage.getItem(key) || 'null');
    let state = remote?.state;
    if (pending && pending.state !== state) {
      if (pending.base === revision || confirm('This device and another device both have changes. Use this device’s save instead of the cloud save? Cancel keeps the cloud save.')) {
        state = pending.state;
      } else localStorage.removeItem(key);
    } else if (pending) localStorage.removeItem(key);

    if (!state && button && (CC.Save.data.warned || CC.Save.count('won')) &&
        confirm('Copy your guest progress into your new account? Your guest save will stay on this browser.')) {
      state = JSON.stringify(CC.Save.data);
    }
    const saved = () => message(frame ? 'Cloud saved' : 'Signed in as ' + (user.displayName || 'player') + ' · Progress saved to your account.');
    let writing = false;
    let latest = remote?.state;
    async function flush() {
      if (writing || !latest) return;
      writing = true;
      message('Saving…');
      try {
        let sent;
        do {
          sent = latest;
          const next = crypto.randomUUID();
          await db.runTransaction(db.getFirestore(client), async tx => {
            const current = (await tx.get(ref)).data();
            if ((current?.revision || null) !== revision) throw Error('conflict');
            tx.set(ref, { state: sent, revision: next });
          });
          revision = next;
          if (latest !== sent) localStorage.setItem(key, JSON.stringify({base: revision, state: latest}));
        } while (latest !== sent);
        if (JSON.parse(localStorage.getItem(key) || 'null')?.state === sent) localStorage.removeItem(key);
        saved();
      } catch (error) {
        message(error.message === 'conflict' ? 'Save conflict · Reload to resolve' : 'Sync paused · Reconnect or reload');
      } finally { writing = false; }
    }
    function save(value) {
      if (latest === value) return;
      latest = value;
      try { localStorage.setItem(key, JSON.stringify({base: revision, state: value})); }
      catch { message('Local backup unavailable'); }
      flush();
    }
    window.arcadeProfile = {data: state ? JSON.parse(state) : {}, save};
    if (state && state !== remote?.state) save(state);
    else if (remote) saved();
    else message(frame ? 'Cloud ready' : 'Signed in · Your next game will save to your account.');
    addEventListener('online', () => { if (localStorage.getItem(key)) flush(); });
    auth.onAuthStateChanged(session, current => { if (current?.uid !== user.uid) location.reload(); });
    start();
  }
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  connect().catch(() => {
    message(frame ? 'Guest · Cloud unavailable' : 'Account saves unavailable. Playing as a guest in this browser.');
    start();
  });
})();
