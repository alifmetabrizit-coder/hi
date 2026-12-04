import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

const VALID_GAME_KEYS = new Set([
  'click', 'reaction', 'memory', 'guess', 'whack',
  'snake', 'race', 'blaster', 'aim', 'runner', 'maze', 'duel'
]);

let app = null;
let auth = null;
let db = null;

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo: (auth?.currentUser?.providerData || []).map((provider) => ({
        providerId: provider.providerId,
        email: provider.email
      }))
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeUsername(raw, uid) {
  let clean = String(raw || '').replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (clean.length < 3) {
    clean = ('Player_' + String(uid || '0000').slice(0, 5)).replace(/[^a-zA-Z0-9_]/g, '');
  }
  return clean.slice(0, 16);
}

function sanitizeDuelName(raw, fallback) {
  const clean = String(raw || '').trim().slice(0, 16);
  return clean || fallback;
}

function sanitizeBest(best) {
  const out = {};
  if (!best || typeof best !== 'object') return out;
  Object.keys(best).forEach((k) => {
    if (!VALID_GAME_KEYS.has(k)) return;
    const val = Math.round(Number(best[k]) || 0);
    if (val >= 0) out[k] = val;
  });
  return out;
}

function sanitizeInt(val, max = 100000000) {
  const n = Math.round(Number(val) || 0);
  return Math.max(0, Math.min(max, n));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

const cloudBridge = {
  ready: false,
  signedIn: false,
  uid: null,
  remoteUsers: {},
  duelUnsub: null,
  duelCode: null,
  duelCreatedBy: false,
  duelWaiting: false,
  callbacks: {
    onReady: null,
    onLeaderboard: null,
    onAuthUser: null
  },

  async init(callbacks = {}) {
    this.callbacks = Object.assign({}, this.callbacks, callbacks);
    let cfg = null;
    try {
      const res = await fetch('firebase-applet-config.json', { cache: 'no-store' });
      if (res.ok) cfg = await res.json();
    } catch {
      cfg = null;
    }
    if (!cfg && window.LMAO_FIREBASE_CONFIG && window.LMAO_FIREBASE_CONFIG.apiKey && String(window.LMAO_FIREBASE_CONFIG.apiKey).indexOf('PASTE') === -1) {
      cfg = window.LMAO_FIREBASE_CONFIG;
    }
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
      this.ready = false;
      if (this.callbacks.onReady) this.callbacks.onReady(false);
      return;
    }

    try {
      app = getApps().length ? getApps()[0] : initializeApp(cfg);
      db = cfg.firestoreDatabaseId
        ? getFirestore(app, cfg.firestoreDatabaseId)
        : getFirestore(app);
      auth = getAuth(app);
      this.ready = true;
      await testConnection();

      // Public non-PII leaderboard subscription
      const lbPath = 'leaderboard';
      const lbQuery = query(collection(db, lbPath), where('isPublic', '==', true), limit(50));
      onSnapshot(
        lbQuery,
        (snap) => {
          const map = {};
          snap.forEach((d) => {
            const data = d.data();
            if (data && data.username && typeof data.xp === 'number') {
              map[data.username] = {
                uid: d.id,
                username: data.username,
                avatar: data.avatar || '🎮',
                xp: data.xp,
                gamesPlayed: data.gamesPlayed || 0
              };
            }
          });
          this.remoteUsers = map;
          if (this.callbacks.onLeaderboard) this.callbacks.onLeaderboard(map);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, lbPath);
          } catch {
            /* logged via handleFirestoreError */
          }
        }
      );

      onAuthStateChanged(auth, async (user) => {
        if (!user) {
          this.signedIn = false;
          this.uid = null;
          if (this.callbacks.onAuthUser) this.callbacks.onAuthUser(null);
          return;
        }
        this.signedIn = true;
        this.uid = user.uid;
        try {
          const userPath = `users/${user.uid}`;
          let cloudData = null;
          try {
            const snap = await getDoc(doc(db, 'users', user.uid));
            if (snap.exists()) cloudData = snap.data();
          } catch (error) {
            handleFirestoreError(error, OperationType.GET, userPath);
          }
          if (this.callbacks.onAuthUser) {
            this.callbacks.onAuthUser({
              uid: user.uid,
              displayName: user.displayName || '',
              cloudData
            });
          }
        } catch {
          if (this.callbacks.onAuthUser) {
            this.callbacks.onAuthUser({
              uid: user.uid,
              displayName: user.displayName || '',
              cloudData: null
            });
          }
        }
      });

      if (this.callbacks.onReady) this.callbacks.onReady(true);
    } catch (e) {
      console.error('Firebase init failed:', e);
      this.ready = false;
      if (this.callbacks.onReady) this.callbacks.onReady(false);
    }
  },

  async signInWithGoogle() {
    if (!auth) throw new Error('Firebase not ready');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  },

  async signOut() {
    if (!auth) return;
    await signOut(auth);
  },

  async saveProfile(localUser) {
    if (!this.ready || !db || !auth?.currentUser || !localUser) return;
    const uid = auth.currentUser.uid;
    const username = sanitizeUsername(localUser.username, uid);
    const avatar = String(localUser.avatar || '🎮').slice(0, 16) || '🎮';
    const xp = sanitizeInt(localUser.xp, 100000000);
    const streak = sanitizeInt(localUser.streak, 10000);
    const lastClaim = sanitizeInt(localUser.lastClaim, Number.MAX_SAFE_INTEGER);
    const gamesPlayed = sanitizeInt(localUser.gamesPlayed, 10000000);
    const best = sanitizeBest(localUser.best);
    const joined = String(localUser.joined || new Date().toISOString()).slice(0, 40);

    const userRef = doc(db, 'users', uid);
    const userPath = `users/${uid}`;
    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
    try {
      if (existingSnap.exists()) {
        await updateDoc(userRef, {
          username,
          avatar,
          xp,
          streak,
          lastClaim,
          gamesPlayed,
          best,
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(userRef, {
          uid,
          username,
          avatar,
          xp,
          streak,
          lastClaim,
          gamesPlayed,
          best,
          joined,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }

    const lbRef = doc(db, 'leaderboard', uid);
    const lbPath = `leaderboard/${uid}`;
    try {
      await setDoc(lbRef, {
        uid,
        username,
        avatar,
        xp,
        gamesPlayed,
        isPublic: true,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, lbPath);
    }
  },

  async createDuel(code, words, name) {
    if (!this.ready || !db || !auth?.currentUser) {
      throw new Error('Sign in with Google first');
    }
    const cleanCode = String(code || '').toUpperCase();
    const duelPath = `duels/${cleanCode}`;
    const duelRef = doc(db, 'duels', cleanCode);
    try {
      await setDoc(duelRef, {
        code: cleanCode,
        status: 'waiting',
        words: Array.isArray(words) && words.length ? words.slice(0, 30) : ['turbo'],
        p1Uid: auth.currentUser.uid,
        p1Name: sanitizeDuelName(name, 'Player 1'),
        p1Score: 0,
        p2Uid: '',
        p2Name: '',
        p2Score: 0,
        winner: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      this.duelCode = cleanCode;
      this.duelCreatedBy = true;
      this.duelWaiting = true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, duelPath);
    }
  },

  async joinDuel(code, name) {
    if (!this.ready || !db || !auth?.currentUser) {
      throw new Error('Sign in with Google first');
    }
    const cleanCode = String(code || '').toUpperCase();
    const duelPath = `duels/${cleanCode}`;
    const duelRef = doc(db, 'duels', cleanCode);
    try {
      const words = await runTransaction(db, async (tx) => {
        const snap = await tx.get(duelRef);
        if (!snap.exists()) throw new Error('Room not found');
        const room = snap.data();
        if (room.status !== 'waiting' || room.p2Uid) {
          throw new Error('Race already started');
        }
        tx.update(duelRef, {
          p2Uid: auth.currentUser.uid,
          p2Name: sanitizeDuelName(name, 'Player 2'),
          p2Score: 0,
          status: 'racing',
          updatedAt: serverTimestamp()
        });
        return room.words || [];
      });
      this.duelCode = cleanCode;
      this.duelCreatedBy = false;
      this.duelWaiting = false;
      return words;
    } catch (error) {
      if (error instanceof Error && (error.message === 'Room not found' || error.message === 'Race already started')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, duelPath);
    }
  },

  watchDuel(code, onUpdate) {
    if (!db) return;
    if (this.duelUnsub) {
      this.duelUnsub();
      this.duelUnsub = null;
    }
    const cleanCode = String(code || '').toUpperCase();
    const duelPath = `duels/${cleanCode}`;
    this.duelCode = cleanCode;
    this.duelUnsub = onSnapshot(
      doc(db, 'duels', cleanCode),
      (snap) => {
        if (!snap.exists()) {
          onUpdate(null);
          return;
        }
        const d = snap.data();
        if (d.status && d.status !== 'waiting') {
          this.duelWaiting = false;
        }
        onUpdate({
          status: d.status,
          winner: d.winner || null,
          p1: { name: d.p1Name, i: d.p1Score || 0 },
          p2: d.p2Uid ? { name: d.p2Name, i: d.p2Score || 0 } : null
        });
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, duelPath);
        } catch {
          /* logged via handleFirestoreError */
        }
      }
    );
  },

  async setDuelProgress(code, slot, score, isWin = false) {
    if (!db || !auth?.currentUser || !code) return;
    const cleanCode = String(code).toUpperCase();
    const duelPath = `duels/${cleanCode}`;
    const field = slot === 'p1' ? 'p1Score' : 'p2Score';
    const payload = {
      [field]: sanitizeInt(score, 100),
      updatedAt: serverTimestamp()
    };
    if (isWin) {
      payload.status = 'done';
      payload.winner = slot;
    }
    try {
      await updateDoc(doc(db, 'duels', cleanCode), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, duelPath);
    }
  },

  async leaveDuel() {
    if (this.duelUnsub) {
      this.duelUnsub();
      this.duelUnsub = null;
    }
    const code = this.duelCode;
    const shouldDelete = this.duelCreatedBy && this.duelWaiting && code && db && auth?.currentUser;
    this.duelCode = null;
    this.duelCreatedBy = false;
    this.duelWaiting = false;
    if (shouldDelete) {
      try {
        await deleteDoc(doc(db, 'duels', code));
      } catch {
        /* ignore if already started or removed */
      }
    }
  }
};

window.LMAO_CLOUD = cloudBridge;
window.dispatchEvent(new Event('lmao-cloud-ready'));
