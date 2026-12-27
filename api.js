/* api.js: the only file that talks to the server. It passes requests on and holds no answers, codes or keys.
 * Errors carry a `code`: BAD_CODE, OFFLINE (keep and send later), SESSION_ENDED, REJECTED (never send again). */
(() => {
  const SERVER = (window.BALL_SPOTTER_SERVER || '').replace(/\/$/, '');
  if (!SERVER) { window.api = window.demoApi; return; }
  const fail = (code) => Object.assign(new Error(code), { code }), img = (id) => SERVER + '/img/' + id;
  let code = '', helperId = '', held = new Set(); /* pictures this page already has */

  async function call(name, args) {
    let res, body;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      res = await fetch(SERVER + '/api/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...args, code }), signal: stop.signal });
      body = await res.json();
    } catch (e) { throw fail('OFFLINE'); } finally { clearTimeout(timer); }
    if (res.ok) return body;
    throw fail(['BAD_CODE', 'SESSION_ENDED', 'REJECTED'].includes(body.code) ? body.code : 'OFFLINE');
  }
  /* answers saved on this device but not sent yet: their pictures must not be handed out again */
  const unsent = () => { try { return JSON.parse(localStorage.getItem('ballspotter.outbox.' + helperId)).map((a) => a.taskId); } catch (e) { return []; } };
  const mixUp = (l) => l.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

  window.api = {
    async login(c) {
      const before = code; code = String(c).trim().toUpperCase();
      try { const me = await call('login'); helperId = me.helperId; held = new Set();
        /* real pictures for the tutorial: never in this public folder, only sent after signing in */
        me.examples = Object.fromEntries(Object.entries(me.examples || {}).map(([k, id]) => [k, img(id)]));
        if (!me.tutorialDone) Object.values(me.examples).forEach((u) => { new Image().src = u; });
        return me; } catch (e) { code = before; throw e; }
    },
    finishTutorial: () => call('finishTutorial'),
    /* practice pictures are drawings, so they can be made here; the server still checks the result */
    async getPractice(n) {
      const clear = mixUp([0, 1, 4, 5, 6, 7]), blur = mixUp([2, 8]), gone = mixUp([3, 9]), run = Date.now();
      const pick = n >= 10 ? mixUp(clear.concat(blur, gone)) : n === 1 ? [5] : [clear[0]].concat(mixUp([clear[1], clear[2], blur[0], gone[0]])).slice(0, n);
      return pick.map((k) => ({ practiceId: 'p' + k + '-' + run, ...window.drawings.practiceShot(k) }));
    },
    async finishPractice(results) { const r = await call('finishPractice', { results }); held = new Set(); return r; },
    async nextFrames(n) {
      const list = await call('nextFrames', { n, have: [...new Set([...held, ...unsent()])] });
      return list.map((f) => { held.add(f.taskId); return { taskId: f.taskId, imageUrl: img(f.image), clipUrls: f.clip.map(img) }; });
    },
    submit: (a) => call('submit', a),
    undo: (taskId) => call('undo', { taskId }),
    getLeaderboard: (range) => call('getLeaderboard', { range }),
    getMyStats: () => call('getMyStats'),
    adminOverview: () => call('adminOverview'),
    adminDisputes: async () => (await call('adminDisputes')).map((d) => ({ ...d, imageUrl: img(d.image) })),
    adminResolve: (frameId, a) => call('adminResolve', { frameId, ...a }),
    adminFillCheck: () => call('adminFillCheck'),
    adminSetStatus: (id, status) => call('adminSetStatus', { helperId: id, status }),
    adminRemoveHelper: (id) => call('adminRemoveHelper', { helperId: id }),
    adminAddHelper: (nickname) => call('adminAddHelper', { nickname }),
    adminExport: async () => new Blob([JSON.stringify(await call('adminExport'), null, 2)], { type: 'application/json' }),
  };
})();
