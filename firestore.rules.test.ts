/**
 * Phase 0: Payload-First Security TDD Test Suite for LMAO GAMING Firestore Rules
 * Verifies all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_TESTS = [
  {
    id: 1,
    name: 'Identity Spoofing on Profile Create',
    path: '/users/userB',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userB',
      username: 'Hacker1',
      avatar: '💀',
      xp: 0,
      streak: 0,
      lastClaim: 0,
      gamesPlayed: 0,
      best: {},
      joined: '2026-12-04T00:00:00.000Z',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      username: 'PlayerA',
      avatar: '🎮',
      xp: 0,
      streak: 0,
      lastClaim: 0,
      gamesPlayed: 0,
      best: {},
      joined: '2026-12-04T00:00:00.000Z',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
      isAdmin: true
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: false },
    payload: {
      uid: 'userA',
      username: 'PlayerA',
      avatar: '🎮',
      xp: 0,
      streak: 0,
      lastClaim: 0,
      gamesPlayed: 0,
      best: {},
      joined: '2026-12-04T00:00:00.000Z',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Username Pattern Poisoning',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      username: '<script>alert(1)</script>',
      avatar: '🎮',
      xp: 0,
      streak: 0,
      lastClaim: 0,
      gamesPlayed: 0,
      best: {},
      joined: '2026-12-04T00:00:00.000Z',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Timestamp Forgery on Profile',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      username: 'PlayerA',
      avatar: '🎮',
      xp: 0,
      streak: 0,
      lastClaim: 0,
      gamesPlayed: 0,
      best: {},
      joined: '2026-12-04T00:00:00.000Z',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Negative XP Injection on Leaderboard',
    path: '/leaderboard/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      username: 'PlayerA',
      avatar: '🎮',
      xp: -50,
      gamesPlayed: 0,
      isPublic: true,
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Unauthorized Leaderboard Overwrite',
    path: '/leaderboard/userB',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userB',
      username: 'PlayerB',
      avatar: '👾',
      xp: 99999,
      gamesPlayed: 100,
      isPublic: true,
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Invalid Duel Code ID Poisoning',
    path: '/duels/INVALID_LONG_KEY_12345',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      code: 'INVALID_LONG_KEY_12345',
      status: 'waiting',
      words: ['turbo'],
      p1Uid: 'userA',
      p1Name: 'PlayerA',
      p1Score: 0,
      p2Uid: '',
      p2Name: '',
      p2Score: 0,
      winner: '',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'State Shortcutting on Duel Create',
    path: '/duels/K7X2',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      code: 'K7X2',
      status: 'done',
      words: ['turbo'],
      p1Uid: 'userA',
      p1Name: 'PlayerA',
      p1Score: 10,
      p2Uid: '',
      p2Name: '',
      p2Score: 0,
      winner: 'p1',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'P2 Hijacking After Race Started',
    path: '/duels/K7X2',
    auth: { uid: 'userC', email_verified: true },
    existing: { status: 'racing', p1Uid: 'userA', p2Uid: 'userB' },
    payload: { p2Uid: 'userC', status: 'racing' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Opponent Score Tampering',
    path: '/duels/K7X2',
    auth: { uid: 'userA', email_verified: true },
    existing: { status: 'racing', p1Uid: 'userA', p2Uid: 'userB', p2Score: 3 },
    payload: { p2Score: 0, winner: 'p1', status: 'done' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Terminal State Violation After Done',
    path: '/duels/K7X2',
    auth: { uid: 'userA', email_verified: true },
    existing: { status: 'done', p1Uid: 'userA', p2Uid: 'userB', winner: 'p2' },
    payload: { winner: 'p1', p1Score: 10 },
    expected: 'PERMISSION_DENIED'
  }
];
