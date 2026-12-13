// Extra student features: insights (streak, topic accuracy), mistake notebook, weak-topic drill, daily challenge.
// Registered from server.js:  require('./extras')(app, { auth, h, oid, Attempt, Question, Session });
module.exports = (app, { auth, h, oid, Attempt, Question, Session }) => {
  const TZ = 'Asia/Dhaka';
  const day = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d); // YYYY-MM-DD
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const strip = qs => qs.map(({ answer, explain, ...r }) => r);

  const topicStats = uid => Attempt.aggregate([
    { $match: { user: uid } },
    { $lookup: { from: 'questions', localField: 'question', foreignField: '_id', as: 'q' } },
    { $unwind: '$q' },
    { $group: { _id: { s: '$q.section', t: '$q.topic' }, attempted: { $sum: 1 }, correct: { $sum: { $cond: ['$correct', 1, 0] } }, seconds: { $sum: '$seconds' } } },
  ]);
  const wrongIds = async uid => (await Attempt.aggregate([
    { $match: { user: uid } }, { $sort: { createdAt: -1 } },
    { $group: { _id: '$question', correct: { $first: '$correct' } } }, { $match: { correct: false } },
  ])).map(x => x._id);

  app.get('/api/insights', auth, h(async (req, res) => {
    const uid = oid(req.uid);
    const [topics, days, wrong] = await Promise.all([
      topicStats(uid),
      Session.aggregate([{ $match: { user: uid } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, sec: { $sum: '$seconds' } } }]),
      wrongIds(uid),
    ]);
    const secByDay = {}; days.forEach(d => secByDay[d._id] = d.sec);
    let streak = 0, d = new Date();
    if (!secByDay[day(d)]) d = new Date(d - 864e5);
    while (secByDay[day(d)]) { streak++; d = new Date(d - 864e5); }
    const keys = Object.keys(secByDay).sort(); let best = 0, run = 0;
    keys.forEach((k, i) => { run = i && Date.parse(k) - Date.parse(keys[i - 1]) === 864e5 ? run + 1 : 1; best = Math.max(best, run); });
    const last14 = Array.from({ length: 14 }, (_, i) => { const k = day(new Date(Date.now() - (13 - i) * 864e5)); return { date: k, sec: secByDay[k] || 0 }; });
    const list = topics.map(x => ({ section: x._id.s, topic: x._id.t, attempted: x.attempted, correct: x.correct, pct: Math.round(100 * x.correct / x.attempted), avgSec: Math.round(x.seconds / x.attempted) }))
      .sort((a, b) => a.pct - b.pct || b.attempted - a.attempted);
    res.json({ streak, best, last14, topics: list, mistakes: wrong.length, weak: list.filter(t => t.attempted >= 2 && t.pct < 60).length });
  }));

  // modes: mistakes | weak | daily  (frontend sends /practice?day=0&section=<mode>, rewritten to this route)
  app.get('/api/practice-extra', auth, h(async (req, res) => {
    const uid = oid(req.uid), mode = req.query.mode; let qs = [];
    if (mode === 'mistakes') qs = await Question.find({ _id: { $in: await wrongIds(uid) } }).lean();
    else if (mode === 'weak') {
      const weak = (await topicStats(uid)).filter(x => x.attempted >= 2 && x.correct / x.attempted < 0.6);
      if (weak.length) qs = await Question.find({ $or: weak.map(x => ({ section: x._id.s, topic: x._id.t })) }).lean();
    }
    if (mode === 'daily' || !qs.length) qs = await Question.aggregate([{ $sample: { size: mode === 'daily' ? 5 : 10 } }]);
    res.json(strip(shuffle(qs).slice(0, 15)));
  }));
};
