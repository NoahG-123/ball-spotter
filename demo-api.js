/* demo-api.js: a pretend server with made-up data, used only while config.js has no server address. Nothing is saved online. */
(() => {
  const W = 1920, H = 1080, STORE = 'ballspotter.fakeserver.v2';
  const wait = (v, ms = 120) => new Promise((r) => setTimeout(() => r(v), ms));
  const fail = (code) => Object.assign(new Error(code), { code });
  const online = () => { if (navigator.onLine === false) throw fail('OFFLINE'); };
  const id = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  const { practiceShot, scene } = window.drawings;

  /* ---------- made-up team ---------- */
  const fresh = () => ({
    goal: 1200, done: 640, settled: [], fill: { checked: 84, goal: 120, wrong: 3 },
    helpers: [
      { helperId: 'h1', code: 'SKY111', nickname: 'Skyler', color: '#9adcf8', all: 312, week: 104, acc: 0.987, streak: 12, checks: Array(40).fill(1), answers: 371, activeMinutes: 34, secondsPerFrame: 5.5 },
      { helperId: 'h2', code: 'MOOSE2', nickname: 'Moose', color: '#f2602a', all: 288, week: 96, acc: 0.981, streak: 10, checks: Array(40).fill(1), answers: 340, activeMinutes: 27, secondsPerFrame: 4.8 },
      { helperId: 'h3', code: 'SPIKE7', nickname: 'Pancake', color: '#e3a94c', all: 251, week: 80, acc: 0.975, streak: 9, answers: 298, activeMinutes: 26, secondsPerFrame: 5.2, today: 12, checking: 34, checks: Array(39).fill(1).concat(0), tutorialDone: true },
      { helperId: 'h4', code: 'NOOR44', nickname: 'Noor', color: '#ffffff', all: 236, week: 71, acc: 0.971, streak: 8, checks: Array(40).fill(1), answers: 283, activeMinutes: 30, secondsPerFrame: 6.4 },
      { helperId: 'h5', code: 'PAUSE1', nickname: 'Dig', color: '#7f9ee0', all: 193, week: 12, acc: 0.925, streak: 0, answers: 260, activeMinutes: 15, secondsPerFrame: 3.4, status: 'paused', pauses: 1, tutorialDone: true, checks: Array(37).fill(1).concat(0, 0, 0) },
      { helperId: 'h6', code: 'NEW123', nickname: 'Rookie', color: '#ff9c78', all: 0, week: 0, acc: null, streak: 0, answers: 0, activeMinutes: 0, secondsPerFrame: 0 },
      { helperId: 'h7', code: 'LAST05', nickname: 'Closer', color: '#c9b6ff', all: 44, week: 9, acc: 0.975, streak: 2, answers: 52, activeMinutes: 5, secondsPerFrame: 5.6, tutorialDone: true, left: 5, checks: Array(39).fill(1).concat(0) },
      { helperId: 'h0', code: 'OWNER1', nickname: 'Coach', color: '#fff7ec', isAdmin: true, all: 0, week: 0, acc: null, streak: 0, answers: 0, activeMinutes: 0, secondsPerFrame: 0, tutorialDone: true },
    ],
  });
  let db;
  try { db = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  if (!db || !db.helpers) db = fresh();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) {} };
  let me = db.helpers.find((h) => h.code === 'SPIKE7') || db.helpers[0];
  const tasks = new Map(), log = [];

  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const state = (h) => h.status === 'paused' ? 'paused' : (h.checks || []).length < 20 ? 'warmup' : 'ok';
  const shown = (h) => (state(h) === 'warmup' ? null : h.acc);
  const alive = () => { online(); if (me.status === 'disabled') throw fail('SESSION_ENDED'); };
  const rollDay = (h) => { if (h.day !== today()) { if (h.day) h.today = 0; h.day = today(); } };
  const points = (n, acc) => n + (acc >= 0.98 ? Math.floor(n / 100) * 10 : 0);

  window.demoApi = {
    async login(code) {
      online();
      const h = db.helpers.find((x) => x.code === String(code).trim().toUpperCase() && x.status !== 'disabled');
      await wait();
      if (!h) throw fail('BAD_CODE');
      me = h; rollDay(h); save();
      return { helperId: h.helperId, nickname: h.nickname, color: h.color, isAdmin: !!h.isAdmin, tutorialDone: !!h.tutorialDone, status: state(h),
        /* extras the design uses if present */ todayCount: h.today || 0, streak: h.streak, accuracy: shown(h), needsAdmin: state(h) === 'paused' && h.pauses > 1 };
    },
    async finishTutorial() { alive(); me.tutorialDone = true; save(); return wait({ ok: true }); },
    async getPractice(n) {
      alive();
      /* a mix every time: clear balls, a blurry one, and one you can't see */
      const mixUp = (l) => l.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), clear = mixUp([0, 1, 4, 5, 6, 7]), blur = mixUp([2, 8]), gone = mixUp([3, 9]);
      const pick = n >= 10 ? mixUp(clear.concat(blur, gone)) : n === 1 ? [5] : [clear[0]].concat(mixUp([clear[1], clear[2], blur[0], gone[0]])).slice(0, n), run = Date.now();
      return wait(pick.map((k, i) => { const p = practiceShot(k), practiceId = 'p' + run + '-' + i; tasks.set(practiceId, p.answer); return { practiceId, imageUrl: p.imageUrl, answer: p.answer }; }));
    },
    async finishPractice(results) {
      alive();
      const good = results.filter((r) => { const a = tasks.get(r.practiceId); return a && a.visible === r.visible && (!a.visible || Math.hypot(a.x - r.x, a.y - r.y) <= 10); }).length;
      const passed = results.length >= 10 ? good >= 9 : good >= 4;
      if (passed && me.status === 'paused' && (me.pauses || 0) < 2) { me.status = 'ok'; me.checks = []; }
      save();
      return wait({ passed, status: state(me) });
    },
    async nextFrames(n) {
      alive();
      if (me.left != null) { n = Math.min(n, me.left); me.left -= n; save(); }
      return wait(Array.from({ length: n }, () => {
        const s = scene(Math.floor(Math.random() * 1e9)), taskId = id();
        tasks.set(taskId, { ...s.answer, check: Math.random() < 1 / 8 });
        return { taskId, imageUrl: s.imageUrl, get clipUrls() { return s.clipUrls; } };
      }), 260);
    },
    async submit({ taskId, visible, x, y, activeMs }) {
      alive(); rollDay(me);
      const t = tasks.get(taskId);
      if (!t || !t.sent) {
        me.today = (me.today || 0) + 1; me.answers++; me.activeMinutes += (activeMs || 0) / 60000;
        me.checking = (me.checking || 0) + 1;
        if (me.checking > 34) { me.checking--; me.all++; me.week++; if (me.all % 2) db.done = Math.min(db.goal, db.done + 1); }
        if (me.today === 20) me.streak++;
        if (t) {
          t.sent = true;
          if (t.check) (me.checks = me.checks || []).push(t.visible === visible && (!visible || Math.hypot(t.x - x, t.y - y) <= 10) ? 1 : 0);
        }
        log.push({ helperId: me.helperId, taskId, visible, x, y, activeMs });
        /* accuracy and pauses move only every 10 answers, so a change never points at one picture */
        if (me.answers % 10 === 0) {
          const c = (me.checks = (me.checks || []).slice(-40));
          if (c.length >= 20) { me.acc = c.reduce((a, b) => a + b, 0) / c.length; if (me.acc < 0.95) { me.status = 'paused'; me.pauses = (me.pauses || 0) + 1; me.checking = 0; } }
        }
        save();
      }
      return wait({ ok: true, status: state(me), todayCount: me.today, streak: me.streak, accuracy: shown(me), needsAdmin: state(me) === 'paused' && me.pauses > 1 });
    },
    async undo(taskId) {
      alive();
      const t = tasks.get(taskId);
      if (!t || !log.length || log[log.length - 1].taskId !== taskId) return wait({ ok: false });
      t.sent = false; log.pop(); me.today--; me.answers--; me.checking = Math.max(0, me.checking - 1); if (t.check) me.checks.pop(); save();
      return wait({ ok: true });
    },
    async getLeaderboard(range) {
      alive();
      const rows = db.helpers.filter((h) => !h.isAdmin && h.status !== 'disabled').map((h) => { const accepted = range === 'week' ? h.week : h.all; return { helperId: h.helperId, nickname: h.nickname, color: h.color, accepted, accuracy: h.acc, streak: h.streak, points: points(accepted, h.acc), me: h === me }; })
        .filter((r) => r.accepted >= 20).sort((a, b) => b.points - a.points);
      return wait({ teamDone: db.done, teamGoal: db.goal, rows });
    },
    async getMyStats() {
      alive();
      const b = [];
      if (me.all >= 10) b.push('first10'); if (me.all >= 100) b.push('first100'); if (me.streak >= 7) b.push('streak7');
      if (me.all >= 200 && me.acc >= 0.98) b.push('sharpshooter'); if (me.all > 240) b.push('night'); if (db.done >= db.goal) b.push('goal');
      return wait({ accepted: me.all, checking: me.checking || 0, accuracy: shown(me), streak: me.streak, badges: b });
    },
    async adminOverview() { online(); return wait({ helpers: db.helpers.filter((h) => !h.isAdmin).map((h) => ({ helperId: h.helperId, nickname: h.nickname, color: h.color, answers: h.answers, accuracy: h.acc, activeMinutes: Math.round(h.activeMinutes), secondsPerFrame: h.secondsPerFrame, status: h.status === 'disabled' ? 'disabled' : state(h) })) }); },
    async adminDisputes() {
      online();
      const near = (t, n, dx, dy) => ({ nickname: n, visible: true, x: Math.round(t.x + dx), y: Math.round(t.y + dy) }), none = (n) => ({ nickname: n, visible: false, x: null, y: null });
      return wait([
        ['f1', 'helpers', 'plain', 31, () => null, (t) => [near(t, 'Skyler', -2, 1), near(t, 'Moose', 24, -14), near(t, 'Noor', -19, 22)]],
        ['g1', 'golden', 'blur', 77, (t) => ({ visible: true, x: Math.round(t.x + 38), y: Math.round(t.y - 9) }), (t) => [near(t, 'Skyler', 1, -1), near(t, 'Moose', -2, 2), near(t, 'Dig', 2, 1)]],
        ['f2', 'helpers', 'hidden', 123, () => null, (t) => [none('Moose'), near(t, 'Dig', 30, -34), near(t, 'Pancake', -26, 12)]],
        ['g2', 'golden', 'plain', 58, () => ({ visible: false, x: null, y: null }), (t) => [near(t, 'Noor', 0, 1), near(t, 'Pancake', 2, -2), near(t, 'Skyler', -1, 0)]],
      ].filter((d) => !db.settled.includes(d[0])).map(([frameId, kind, look, seed, owner, helpers]) => {
        const c = scene(seed, look);
        return { frameId, kind, imageUrl: c.imageUrl, ownerAnswer: owner(c.at), answers: helpers(c.at) };
      }));
    },
    async adminResolve(frameId, answer) {
      const d = (await this.adminDisputes()).find((x) => x.frameId === frameId);
      if (!d) return { ok: true };
      db.settled.push(frameId); log.push({ frameId, owner: true, ...answer });
      if (d.kind === 'helpers') db.done++;
      /* a golden answer that was wrong: the helpers who had it right get their point back, and nobody stays paused for it */
      else d.answers.forEach((a) => {
        const right = a.visible === answer.visible && (!a.visible || Math.hypot(a.x - answer.x, a.y - answer.y) <= 10), h = db.helpers.find((x) => x.nickname === a.nickname);
        const miss = h && h.checks ? h.checks.lastIndexOf(0) : -1;
        if (!right || miss < 0) return;
        h.checks[miss] = 1; h.acc = h.checks.reduce((n, v) => n + v, 0) / h.checks.length;
        if (h.status === 'paused' && h.acc >= 0.95) { h.status = 'ok'; h.pauses = Math.max(0, (h.pauses || 0) - 1); }
      });
      save();
      return wait({ ok: true });
    },
    async adminFillCheck() { online(); return wait({ ...db.fill }); },
    async adminSetStatus(helperId, status) { online(); const h = db.helpers.find((x) => x.helperId === helperId); if (h.status === 'paused' && status === 'ok') { h.checks = []; h.pauses = 0; } h.status = status; save(); return wait({ ok: true }); },
    async adminRemoveHelper(helperId) { online(); if (!db.helpers.some((x) => x.helperId === helperId && !x.isAdmin)) throw fail('REJECTED'); db.helpers = db.helpers.filter((x) => x.helperId !== helperId); save(); return wait({ ok: true }); },
    async adminAddHelper(nickname) {
      online();
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => abc[n % 32]).join('');
      db.helpers.push({ helperId: 'h' + id(), code, nickname, color: ['#9adcf8', '#f2602a', '#e3a94c', '#ffffff'][db.helpers.length % 4], all: 0, week: 0, acc: null, streak: 0, answers: 0, activeMinutes: 0, secondsPerFrame: 0 });
      save(); return wait({ code });
    },
    async adminExport() { online(); return wait(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), size: [W, H], answers: log }, null, 2)], { type: 'application/json' })); },
  };
})();
