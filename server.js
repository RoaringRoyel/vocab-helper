require('dotenv').config();

const express = require('express'), mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'), path = require('path');
const { plan, questions, vocab } = require('./data');
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const S = mongoose.Schema, OID = S.Types.ObjectId;
const User = mongoose.model('User', new S({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  hash: { type: String, required: true },
  vocabKnown: [String],
  shareProgress: { type: Boolean, default: false },
}, { timestamps: true }));
const Question = mongoose.model('Question', new S({ day: Number, section: String, topic: String, text: String, options: [String], answer: Number, explain: String }));
const Attempt = mongoose.model('Attempt', new S({ user: { type: OID, index: true }, question: OID, day: Number, section: String, correct: Boolean, seconds: Number }, { timestamps: true }));
const Session = mongoose.model('Session', new S({ user: { type: OID, index: true }, day: Number, section: String, seconds: Number, correct: Number, total: Number }, { timestamps: true }));

const h = f => (req, res) => f(req, res).catch(e => res.status(500).json({ error: e.message }));
const sign = u => jwt.sign({ id: u._id }, SECRET, { expiresIn: '30d' });
const auth = (req, res, next) => {
  try { req.uid = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET).id; next(); }
  catch { res.status(401).json({ error: 'Please log in' }); }
};
const oid = id => new mongoose.Types.ObjectId(id);

app.post('/api/register', h(async (req, res) => {
  const { name, email, password } = req.body;
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanName || !/^\S+@\S+\.\S+$/.test(cleanEmail) || typeof password !== 'string' || password.length < 6)
    return res.status(400).json({ error: 'Enter name, valid email and a 6+ character password' });
  if (await User.findOne({ email: cleanEmail })) return res.status(400).json({ error: 'Email already registered' });
  let u;
  try {
    u = await User.create({ name: cleanName, email: cleanEmail, hash: await bcrypt.hash(password, 10) });
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ error: 'Email already registered' });
    throw e;
  }
  res.json({ token: sign(u), name: u.name });
}));
app.post('/api/login', h(async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const u = await User.findOne({ email });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.hash))) return res.status(400).json({ error: 'Wrong email or password' });
  res.json({ token: sign(u), name: u.name });
}));
app.get('/api/me', auth, h(async (req, res) => {
  const u = await User.findById(req.uid).select('name shareProgress');
  res.json({ name: u.name, shareProgress: u.shareProgress });
}));
app.post('/api/progress-sharing', auth, h(async (req, res) => {
  if (typeof req.body.enabled !== 'boolean') return res.status(400).json({ error: 'Choose whether to share progress' });
  const u = await User.findByIdAndUpdate(req.uid, { shareProgress: req.body.enabled }, { new: true }).select('shareProgress');
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({ shareProgress: u.shareProgress });
}));
app.get('/api/community', auth, h(async (req, res) => {
  const members = await User.find({ shareProgress: true }).select('_id name').lean();
  if (!members.length) return res.json([]);
  const userIds = members.map(member => member._id);
  const [questionCounts, sectionStats, questionProgress, studyTimes] = await Promise.all([
    Question.aggregate([{ $group: { _id: '$day', total: { $sum: 1 } } }]),
    Attempt.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: { user: '$user', section: '$section' }, attempted: { $sum: 1 }, correct: { $sum: { $cond: ['$correct', 1, 0] } } } },
    ]),
    Attempt.aggregate([
      { $match: { user: { $in: userIds }, day: { $gte: 1, $lte: 10 } } },
      { $group: { _id: { user: '$user', day: '$day', question: '$question' } } },
    ]),
    Session.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: '$user', seconds: { $sum: '$seconds' } } },
    ]),
  ]);
  const goals = new Map(questionCounts.map(item => [item._id, item.total]));
  const statsByUser = new Map(members.map(member => [member._id.toString(), {
    attempted: 0,
    correct: 0,
    sections: {},
    questionsByDay: {},
    studySeconds: 0,
  }]));
  sectionStats.forEach(item => {
    const stats = statsByUser.get(item._id.user.toString());
    if (!stats) return;
    const section = {
      attempted: item.attempted,
      correct: item.correct,
      accuracy: item.attempted ? Math.round(100 * item.correct / item.attempted) : 0,
    };
    stats.sections[item._id.section] = section;
    stats.attempted += section.attempted;
    stats.correct += section.correct;
  });
  questionProgress.forEach(item => {
    const stats = statsByUser.get(item._id.user.toString());
    if (stats) stats.questionsByDay[item._id.day] = (stats.questionsByDay[item._id.day] || 0) + 1;
  });
  studyTimes.forEach(item => {
    const stats = statsByUser.get(item._id.toString());
    if (stats) stats.studySeconds = item.seconds;
  });
  res.json(members.map(member => {
    const stats = statsByUser.get(member._id.toString());
    let completedDays = 0;
    for (let day = 1; day <= 9; day++) {
      const goal = goals.get(day) || 0;
      if (goal && (stats.questionsByDay[day] || 0) >= goal) completedDays++;
    }
    if ((stats.questionsByDay[10] || 0) >= 20) completedDays++;
    return {
      name: member.name,
      planCompletion: { completedDays, totalDays: 10 },
      questions: {
        attempted: stats.attempted,
        correct: stats.correct,
        accuracy: stats.attempted ? Math.round(100 * stats.correct / stats.attempted) : 0,
      },
      sections: stats.sections,
      studySeconds: stats.studySeconds,
    };
  }).sort((a, b) => b.planCompletion.completedDays - a.planCompletion.completedDays
    || b.questions.accuracy - a.questions.accuracy
    || b.questions.attempted - a.questions.attempted
    || a.name.localeCompare(b.name)));
}));

// 10-day plan + this user's progress per day
app.get('/api/plan', auth, h(async (req, res) => {
  const uid = oid(req.uid);
  const [qc, done, time] = await Promise.all([
    Question.aggregate([{ $group: { _id: { d: '$day', s: '$section' }, n: { $sum: 1 } } }]),
    Attempt.aggregate([{ $match: { user: uid } }, { $group: { _id: { d: '$day', q: '$question' }, c: { $max: { $cond: ['$correct', 1, 0] } } } }, { $group: { _id: '$_id.d', done: { $sum: 1 }, right: { $sum: '$c' } } }]),
    Session.aggregate([{ $match: { user: uid } }, { $group: { _id: '$day', sec: { $sum: '$seconds' } } }]),
  ]);
  res.json(plan.map(p => {
    const counts = { english: 0, math: 0, analytical: 0 };
    qc.filter(x => x._id.d === p.day).forEach(x => counts[x._id.s] = x.n);
    const d = done.find(x => x._id === p.day) || {}, t = time.find(x => x._id === p.day) || {};
    return { ...p, counts, total: p.day === 10 ? 20 : Object.values(counts).reduce((a, b) => a + b, 0), done: d.done || 0, right: d.right || 0, seconds: t.sec || 0 };
  }));
}));

// questions WITHOUT answers
app.get('/api/practice', auth, h(async (req, res) => {
  const day = +req.query.day, sec = req.query.section;
  let qs;
  if (day === 10 || sec === 'mock') qs = await Question.aggregate([{ $sample: { size: 20 } }]);
  else qs = await Question.find(sec && sec !== 'all' ? { day, section: sec } : { day }).lean();
  res.json(qs.map(({ answer, explain, ...r }) => r));
}));
app.post('/api/answer', auth, h(async (req, res) => {
  const { questionId, choice, seconds, day } = req.body;
  const q = await Question.findById(questionId);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  const correct = choice === q.answer;
  await Attempt.create({ user: req.uid, question: q._id, day, section: q.section, correct, seconds: Math.min(+seconds || 0, 1800) });
  res.json({ correct, answer: q.answer, explain: q.explain });
}));
app.post('/api/session', auth, h(async (req, res) => {
  const { day, section, seconds, correct, total } = req.body;
  await Session.create({ user: req.uid, day, section, seconds: Math.min(+seconds || 0, 14400), correct, total });
  res.json({ ok: true });
}));

app.get('/api/stats', auth, h(async (req, res) => {
  const uid = oid(req.uid), today = new Date(); today.setHours(0, 0, 0, 0);
  const [bySec, tot, td, u] = await Promise.all([
    Attempt.aggregate([{ $match: { user: uid } }, { $group: { _id: '$section', attempted: { $sum: 1 }, correct: { $sum: { $cond: ['$correct', 1, 0] } }, seconds: { $sum: '$seconds' } } }]),
    Session.aggregate([{ $match: { user: uid } }, { $group: { _id: null, sec: { $sum: '$seconds' }, n: { $sum: 1 } } }]),
    Session.aggregate([{ $match: { user: uid, createdAt: { $gte: today } } }, { $group: { _id: null, sec: { $sum: '$seconds' } } }]),
    User.findById(uid),
  ]);
  const sections = {}; bySec.forEach(x => sections[x._id] = x);
  res.json({ sections, totalSeconds: tot[0]?.sec || 0, sessions: tot[0]?.n || 0, todaySeconds: td[0]?.sec || 0, vocab: { known: u.vocabKnown.length, total: vocab.length } });
}));

app.get('/api/vocab', auth, h(async (req, res) => {
  const u = await User.findById(req.uid);
  res.json(vocab.map(v => ({ ...v, known: u.vocabKnown.includes(v.w) })));
}));
app.post('/api/vocab', auth, h(async (req, res) => {
  await User.updateOne({ _id: req.uid }, req.body.known ? { $addToSet: { vocabKnown: req.body.w } } : { $pull: { vocabKnown: req.body.w } });
  res.json({ ok: true });
}));

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is not set. Add it to your .env file or environment variables.');
  process.exit(1);
}

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  if (process.argv.includes('--reseed')) await Question.deleteMany({});
  if (!(await Question.countDocuments())) { await Question.insertMany(questions); console.log('Seeded', questions.length, 'questions'); }
  app.listen(process.env.PORT || 3000, () => console.log('Running'));
}).catch(e => { console.error(e); process.exit(1); });
