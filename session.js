/* session.js: the labelling session. Holds the picture queue, the unsent answers and the last 10 answers.
   A confirmed answer is written to this device BEFORE it is sent, and removed only when the server says ok. */
window.createSession = function (me) {
  const api = window.api, KEY = 'ballspotter.outbox.' + (me.helperId || 'me'), AHEAD = 4, BACK = 10;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(s.outbox)); } catch (e) {} };
  const subs = new Set();
  const emit = () => subs.forEach((f) => f(s));
  let past = [], undoing = false, filling = null, sending = null, sendingId = null, timer = null, dead = false;

  const s = {
    frames: [], outbox: read(), done: 0,
    get last() { return (!undoing && past[past.length - 1]) || null; },
    today: me.todayCount || 0, streak: me.streak || 0, accuracy: me.accuracy == null ? null : me.accuracy,
    status: me.status || 'ok', needsAdmin: !!me.needsAdmin, offline: false, ended: false, empty: false,
    on(f) { subs.add(f); return () => subs.delete(f); },
    /* what the screen should show */
    view() { return s.ended ? 'ended' : s.frames.length ? 'work' : s.offline ? 'offline' : s.empty ? 'empty' : 'loading'; },

    fill() {
      if (dead || filling || s.ended || s.empty || s.frames.length >= AHEAD) return filling;
      filling = api.nextFrames(AHEAD - s.frames.length).then((list) => {
        s.offline = false;
        if (!list.length) s.empty = true;
        const known = new Set(s.frames.concat(s.outbox).map((f) => f.taskId));
        list.filter((f) => !known.has(f.taskId)).forEach((f) => { f.preload = new Image(); f.preload.src = f.imageUrl; s.frames.push(f); });
      }, trouble).then(() => { filling = null; emit(); if (!s.offline && s.frames.length && s.frames.length < AHEAD) s.fill(); });
      return filling;
    },

    confirm(answer) {
      const task = s.frames.shift();
      if (!task) return;
      s.outbox.push({ taskId: task.taskId, ...answer });
      write();
      past = past.concat({ task, answer }).slice(-BACK); s.today++; s.done++;
      emit(); s.flush(); s.fill();
    },

    flush() {
      if (dead || sending || !s.outbox.length || s.ended) return sending;
      const a = s.outbox[0]; sendingId = a.taskId;
      let more = true;
      sending = api.submit(a).then((r) => {
        drop(a.taskId); s.offline = false;
        if (r.todayCount != null) s.today = r.todayCount + s.outbox.length;
        s.streak = r.streak; s.accuracy = r.accuracy; s.status = r.status; s.needsAdmin = !!r.needsAdmin;
      }, (e) => { if (e.code === 'REJECTED') drop(a.taskId); else { more = false; trouble(e); } })
        .then(() => { sending = null; sendingId = null; emit(); if (more) s.flush(); });
      return sending;
    },

    /* takes back the last answer and brings its picture back, with the old answer in task.was. Up to 10 times in a row */
    async undo() {
      const l = s.last;
      if (!l) return null;
      undoing = true; emit();
      try {
        if (sendingId === l.task.taskId) await sending;
        if (s.outbox.some((a) => a.taskId === l.task.taskId)) drop(l.task.taskId);
        else { const r = await api.undo(l.task.taskId); if (!r.ok) throw new Error('late'); }
      } catch (e) { if (e.message === 'late') past = []; if (e.code) trouble(e); return null; }
      finally { undoing = false; emit(); }
      past = past.filter((p) => p !== l);
      s.today = Math.max(0, s.today - 1); s.done = Math.max(0, s.done - 1);
      l.task.was = l.answer; s.frames.unshift(l.task); emit();
      return l.answer;
    },

    skip() { s.frames.shift(); emit(); s.fill(); },
    retry() { s.empty = false; s.offline = false; emit(); s.flush(); return s.fill(); },
    dispose() { dead = true; clearInterval(timer); window.removeEventListener('online', s.retry); subs.clear(); },
  };
  function drop(id) { s.outbox = s.outbox.filter((a) => a.taskId !== id); write(); }
  function trouble(e) { if (e && e.code === 'SESSION_ENDED') s.ended = true; else s.offline = true; }

  timer = setInterval(() => { if (s.outbox.length || s.offline) { s.flush(); s.fill(); } }, 8000);
  window.addEventListener('online', s.retry);
  /* these drawings must already be here when the internet goes away */
  s.art = ['offline', 'torn', 'flag', 'wave', 'sharpen'].map((n) => { const i = new Image(); i.src = './art/' + n + '.svg'; return i; });
  s.flush(); s.fill();
  return s;
};
