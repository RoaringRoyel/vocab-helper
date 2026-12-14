// Computer Science section: study notes + practice, stored separately from the IBA question bank.
const mongoose = require('mongoose');
const TOPICS = require('./cs-data.json');
module.exports = (app, { auth, h, oid }) => {
  const S = mongoose.Schema;
  const CsAttempt = mongoose.models.CsAttempt || mongoose.model('CsAttempt', new S({
    user: { type: S.Types.ObjectId, index: true }, topic: String, qi: Number, correct: Boolean, seconds: Number,
  }, { timestamps: true }));
  const find = slug => TOPICS.find(t => t.slug === slug);

  app.get('/api/cs/topics', auth, h(async (req, res) => {
    const rows = await CsAttempt.aggregate([
      { $match: { user: oid(req.uid) } }, { $sort: { createdAt: 1 } },
      { $group: { _id: { t: '$topic', q: '$qi' }, ok: { $last: '$correct' }, n: { $sum: 1 }, sec: { $sum: '$seconds' } } },
      { $group: { _id: '$_id.t', done: { $sum: 1 }, right: { $sum: { $cond: ['$ok', 1, 0] } }, tries: { $sum: '$n' }, sec: { $sum: '$sec' } } },
    ]);
    res.json(TOPICS.map(t => {
      const r = rows.find(x => x._id === t.slug) || {};
      return { slug: t.slug, icon: t.icon, title: t.title, blurb: t.blurb, points: t.notes.reduce((a, n) => a + n[1].length, 0),
        total: t.qs.length, done: r.done || 0, right: r.right || 0, seconds: r.sec || 0 };
    }));
  }));

  // slug "all" = mixed set of 15 random questions across topics
  app.get('/api/cs/topic/:slug', auth, h(async (req, res) => {
    const strip = (t, i) => ({ t: t.slug, qi: i, topic: t.title, text: t.qs[i][0], options: t.qs[i][1] });
    if (req.params.slug === 'all') {
      const pool = TOPICS.flatMap(t => t.qs.map((_, i) => strip(t, i)));
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      return res.json({ slug: 'all', title: 'Mixed CS quiz', icon: '🎯', notes: [], qs: pool.slice(0, 15) });
    }
    const t = find(req.params.slug);
    if (!t) return res.status(404).json({ error: 'Topic not found' });
    res.json({ slug: t.slug, title: t.title, icon: t.icon, notes: t.notes, qs: t.qs.map((_, i) => strip(t, i)) });
  }));

  app.post('/api/cs/answer', auth, h(async (req, res) => {
    const { t: slug, qi, choice, seconds } = req.body, t = find(slug), q = t && t.qs[qi];
    if (!q) return res.status(404).json({ error: 'Question not found' });
    const correct = choice === q[1][q[2]];   // compare text so the client may shuffle options
    await CsAttempt.create({ user: req.uid, topic: slug, qi, correct, seconds: Math.min(+seconds || 0, 1800) });
    res.json({ correct, answer: q[1][q[2]], explain: q[3] });
  }));
};
