require('dotenv').config();

const { randomUUID } = require('crypto');
const express = require('express'), mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'), path = require('path');
const { plan, questions, vocab, jobs } = require('./data');
const module2Questions = require('./module2-questions.json');
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const allowRegistration = process.env.ALLOW_REGISTRATION === 'true';
const activityPageLabels = {
  dashboard: 'Dashboard',
  study_plan: 'Study plan',
  practice: 'Practice',
  computer_science: 'Computer Science',
  math: 'Math',
  vocabulary: 'Vocabulary',
  vocabulary_review: 'Vocabulary review',
  quizzes: 'Quiz sets',
  quiz: 'Quiz',
  community: 'Community',
  profile: 'Member profile',
  jobs: 'Job board',
  writing: 'Writing',
  resources: 'Resources',
};
const app = express();
app.use(express.json({ limit: '500kb' }));
app.use('/vendor/katex', express.static(path.join(__dirname, 'node_modules', 'katex', 'dist')));
app.use(express.static(path.join(__dirname, 'public')));

const S = mongoose.Schema, OID = S.Types.ObjectId;
const User = mongoose.model('User', new S({
  publicProfileId: { type: String, default: () => randomUUID(), unique: true, sparse: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  hash: { type: String, required: true },
  bio: { type: String, trim: true, maxlength: 400, default: '' },
  profilePicture: { type: String, maxlength: 420000, default: '' },
  socials: {
    linkedin: { type: String, trim: true, maxlength: 300, default: '' },
    github: { type: String, trim: true, maxlength: 300, default: '' },
    instagram: { type: String, trim: true, maxlength: 300, default: '' },
    website: { type: String, trim: true, maxlength: 300, default: '' },
  },
  vocabKnown: [String],
}, { timestamps: true }));
const ActivityLog = mongoose.model('ActivityLog', new S({
  user: { type: OID, ref: 'User', required: true, index: true },
  page: { type: String, enum: Object.keys(activityPageLabels), required: true },
}, { timestamps: true }));
ActivityLog.schema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });
const Question = mongoose.model('Question', new S({
  day: Number, section: String, topic: String, type: String, text: String, options: [String], answer: Number, explain: String,
  module: { type: Number, default: 0, index: true },
  moduleNumber: Number,
  sourceId: { type: String, unique: true, sparse: true },
}));
const Attempt = mongoose.model('Attempt', new S({
  user: { type: OID, index: true }, question: OID, day: Number, module: Number,
  section: String, correct: Boolean, seconds: Number,
}, { timestamps: true }));
const Session = mongoose.model('Session', new S({ user: { type: OID, index: true }, day: Number, section: String, seconds: Number, correct: Number, total: Number }, { timestamps: true }));
const VocabEntry = mongoose.model('VocabEntry', new S({
  word: { type: String, required: true, trim: true, maxlength: 100 },
  wordKey: { type: String, required: true, unique: true },
  meaning: { type: String, required: true, trim: true, maxlength: 500 },
  practiceLine: { type: String, trim: true, maxlength: 500, default: '' },
  memoryNote: { type: String, trim: true, maxlength: 500, default: '' },
  importance: { type: Number, min: 1, max: 5, default: 3 },
  lists: { type: [{ type: Number, min: 1, max: 27 }], default: [] },
  picture: { type: String, trim: true, maxlength: 20, default: '' },
  tags: { type: [String], default: ['IBA'] },
  creator: { type: OID, ref: 'User', default: null },
}, { timestamps: true }));
const QuizSet = mongoose.model('QuizSet', new S({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  kind: { type: String, enum: ['vocabulary', 'module2'], default: 'vocabulary' },
  words: [{ type: OID, ref: 'VocabEntry' }],
  questions: [{ type: OID, ref: 'Question' }],
  scheduledAt: { type: Date, required: true },
  durationMinutes: { type: Number, min: 1, max: 180, required: true },
  creator: { type: OID, ref: 'User', required: true },
}, { timestamps: true }));
const QuizAttempt = mongoose.model('QuizAttempt', new S({
  quizSet: { type: OID, ref: 'QuizSet', index: true },
  user: { type: OID, ref: 'User', index: true },
  questions: [{ entry: OID, prompt: String, options: [String], correctIndex: Number, choice: Number }],
  score: { type: Number, default: 0 },
  elapsedSeconds: { type: Number, default: 0 },
  submittedAt: { type: Date, default: null },
}, { timestamps: true }));
QuizAttempt.schema.index({ quizSet: 1, user: 1 }, { unique: true });
const Job = mongoose.model('Job', new S({
  company: { type: String, required: true, trim: true, maxlength: 120 },
  applyLink: { type: String, required: true, trim: true, unique: true, maxlength: 2000 },
  deadline: { type: Date, default: null },
  position: { type: String, required: true, trim: true, maxlength: 150 },
  type: { type: String, trim: true, maxlength: 80, default: '' },
}, { timestamps: true }));
const JobApplication = mongoose.model('JobApplication', new S({
  job: { type: OID, ref: 'Job', required: true },
  user: { type: OID, ref: 'User', required: true },
  status: { type: String, enum: ['Not applied', 'Interested', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'], required: true },
  secondaryStatus: { type: String, trim: true, maxlength: 120, default: '' },
  dateApplied: { type: Date, default: null },
  comments: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true }));
JobApplication.schema.index({ job: 1, user: 1 }, { unique: true });
const PersonalItem = mongoose.model('PersonalItem', new S({
  user: { type: OID, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  kind: { type: String, enum: ['goal', 'daily', 'todo'], required: true },
  dueDate: { type: String, default: '' },
  completed: { type: Boolean, default: false },
}, { timestamps: true }));
const SharedTask = mongoose.model('SharedTask', new S({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  assignedTo: { type: OID, ref: 'User', required: true, index: true },
  createdBy: { type: OID, ref: 'User', required: true, index: true },
  dueDate: { type: String, default: '' },
  completed: { type: Boolean, default: false },
}, { timestamps: true }));

const h = f => (req, res) => f(req, res).catch(e => res.status(500).json({ error: e.message }));
const sign = u => jwt.sign({ id: u._id }, SECRET, { expiresIn: '30d' });
const auth = (req, res, next) => {
  try { req.uid = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET).id; next(); }
  catch { res.status(401).json({ error: 'Please log in' }); }
};
const oid = id => new mongoose.Types.ObjectId(id);
const socialUrl = (value, allowedHosts) => {
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  if (!clean) return '';
  if (clean.length > 300) return null;
  let url;
  try { url = new URL(clean); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const hostname = url.hostname.toLowerCase();
  if (allowedHosts && !allowedHosts.some(host => hostname === host || hostname.endsWith(`.${host}`))) return null;
  return url.href;
};

app.get('/api/config', (req, res) => {
  res.json({ allowRegistration });
});
app.post('/api/register', h(async (req, res) => {
  if (!allowRegistration) return res.status(403).json({ error: 'New account registration is temporarily disabled' });
  const { name, email, password } = req.body;
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanName || cleanName.length > 100 || !/^\S+@\S+\.\S+$/.test(cleanEmail) || typeof password !== 'string' || password.length < 6)
    return res.status(400).json({ error: 'Enter a name (up to 100 characters), valid email and a 6+ character password' });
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
  const u = await User.findById(req.uid).select('publicProfileId name email bio profilePicture socials');
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({ id: u.publicProfileId, name: u.name, email: u.email, bio: u.bio || '', profilePicture: u.profilePicture || '', socials: u.socials || {} });
}));
app.post('/api/activity', auth, h(async (req, res) => {
  const { page } = req.body;
  if (typeof page !== 'string' || !Object.prototype.hasOwnProperty.call(activityPageLabels, page))
    return res.status(400).json({ error: 'Choose a valid site section' });
  const recent = await ActivityLog.findOne({
    user: req.uid,
    page,
    createdAt: { $gte: new Date(Date.now() - 60 * 1000) },
  }).select('_id').lean();
  if (!recent) await ActivityLog.create({ user: req.uid, page });
  res.json({ ok: true });
}));
app.post('/api/profile', auth, h(async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))
    return res.status(400).json({ error: 'Enter profile details as an object' });
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const bio = typeof req.body.bio === 'string' ? req.body.bio.trim() : '';
  if (!name || name.length > 100) return res.status(400).json({ error: 'Enter a name up to 100 characters' });
  if (typeof req.body.bio !== 'string' || bio.length > 400) return res.status(400).json({ error: 'Bio must be 400 characters or fewer' });
  const inputSocials = req.body.socials;
  if (!inputSocials || typeof inputSocials !== 'object' || Array.isArray(inputSocials))
    return res.status(400).json({ error: 'Enter social links as a profile object' });
  const socials = {
    linkedin: socialUrl(inputSocials.linkedin, ['linkedin.com']),
    github: socialUrl(inputSocials.github, ['github.com']),
    instagram: socialUrl(inputSocials.instagram, ['instagram.com']),
    website: socialUrl(inputSocials.website, null),
  };
  if (Object.values(socials).some(value => value === null))
    return res.status(400).json({ error: 'Use valid HTTPS links for your socials and website' });

  const hasPicture = Object.prototype.hasOwnProperty.call(req.body, 'profilePicture');
  let profilePicture;
  if (hasPicture) {
    profilePicture = req.body.profilePicture;
    if (profilePicture === null || profilePicture === '') profilePicture = '';
    else {
      const match = typeof profilePicture === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(profilePicture);
      if (!match) return res.status(400).json({ error: 'Profile photo must be a JPEG image' });
      const image = Buffer.from(match[1], 'base64');
      if (image.length > 300 * 1024 || image.toString('base64') !== match[1] ||
          image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff ||
          image[image.length - 2] !== 0xff || image[image.length - 1] !== 0xd9)
        return res.status(400).json({ error: 'Profile photo must be a valid JPEG under 300 KB' });
    }
  }

  const user = await User.findById(req.uid);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const currentPassword = req.body.currentPassword;
  const newPassword = req.body.newPassword;
  if (currentPassword !== undefined || newPassword !== undefined) {
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' ||
        newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72)
      return res.status(400).json({ error: 'Enter your current password and a new password of 8-72 characters' });
    if (!(await bcrypt.compare(currentPassword, user.hash)))
      return res.status(400).json({ error: 'Current password is incorrect' });
    user.hash = await bcrypt.hash(newPassword, 10);
  }
  user.name = name;
  user.bio = bio;
  user.socials = socials;
  if (hasPicture) user.profilePicture = profilePicture;
  await user.save();
  res.json({
    id: user.publicProfileId, name: user.name, email: user.email,
    bio: user.bio || '', profilePicture: user.profilePicture || '', socials: user.socials || {},
  });
}));
app.get('/api/community', auth, h(async (req, res) => {
  const members = await User.find().select('_id publicProfileId name vocabKnown bio profilePicture socials').lean();
  if (!members.length) return res.json([]);
  const userIds = members.map(member => member._id);
  const [questionCounts, sectionStats, questionProgress, studyTimes, quizStats, quizWinners, mathQuizStats] = await Promise.all([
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
    QuizAttempt.aggregate([
      { $match: { user: { $in: userIds }, submittedAt: { $ne: null } } },
      { $project: { user: 1, score: 1, total: { $size: { $ifNull: ['$questions', []] } } } },
      { $group: { _id: '$user', completed: { $sum: 1 }, correct: { $sum: '$score' }, total: { $sum: '$total' } } },
    ]),
    QuizAttempt.aggregate([
      { $match: { user: { $in: userIds }, submittedAt: { $ne: null } } },
      { $sort: { quizSet: 1, score: -1, elapsedSeconds: 1 } },
      { $group: { _id: '$quizSet', winner: { $first: '$user' } } },
      { $group: { _id: '$winner', wins: { $sum: 1 } } },
    ]),
    QuizAttempt.aggregate([
      { $match: { user: { $in: userIds }, submittedAt: { $ne: null } } },
      { $lookup: { from: QuizSet.collection.name, localField: 'quizSet', foreignField: '_id', as: 'quizDetails' } },
      { $unwind: '$quizDetails' },
      { $match: { 'quizDetails.kind': 'module2' } },
      { $project: { user: 1, score: 1, total: { $size: { $ifNull: ['$questions', []] } } } },
      { $group: { _id: '$user', completed: { $sum: 1 }, correct: { $sum: '$score' }, total: { $sum: '$total' } } },
    ]),
  ]);
  const goals = new Map(questionCounts.map(item => [item._id, item.total]));
  const statsByUser = new Map(members.map(member => [member._id.toString(), {
    attempted: 0,
    correct: 0,
    sections: {},
    questionsByDay: {},
    studySeconds: 0,
    quizzesCompleted: 0,
    quizCorrect: 0,
    quizQuestions: 0,
    quizWins: 0,
    mathQuizzesCompleted: 0,
    mathQuizCorrect: 0,
    mathQuizQuestions: 0,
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
  quizStats.forEach(item => {
    const stats = statsByUser.get(item._id.toString());
    if (!stats) return;
    stats.quizzesCompleted = item.completed;
    stats.quizCorrect = item.correct;
    stats.quizQuestions = item.total;
  });
  quizWinners.forEach(item => {
    const stats = statsByUser.get(item._id.toString());
    if (stats) stats.quizWins = item.wins;
  });
  mathQuizStats.forEach(item => {
    const stats = statsByUser.get(item._id.toString());
    if (!stats) return;
    stats.mathQuizzesCompleted = item.completed;
    stats.mathQuizCorrect = item.correct;
    stats.mathQuizQuestions = item.total;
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
      id: member.publicProfileId,
      name: member.name,
      isMe: member._id.toString() === req.uid,
      bio: member.bio || '',
      profilePicture: member.profilePicture || '',
      socials: member.socials || {},
      vocabulary: { wordsCompleted: (member.vocabKnown || []).length },
      quizzes: {
        completed: stats.quizzesCompleted,
        wins: stats.quizWins,
        accuracy: stats.quizQuestions ? Math.round(100 * stats.quizCorrect / stats.quizQuestions) : 0,
        mathCompleted: stats.mathQuizzesCompleted,
        mathAccuracy: stats.mathQuizQuestions ? Math.round(100 * stats.mathQuizCorrect / stats.mathQuizQuestions) : 0,
      },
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
app.get('/api/profiles/:publicProfileId', auth, h(async (req, res) => {
  const publicProfileId = req.params.publicProfileId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(publicProfileId))
    return res.status(404).json({ error: 'Member not found' });
  const member = await User.findOne({ publicProfileId }).select('_id publicProfileId name bio profilePicture socials vocabKnown').lean();
  if (!member) return res.status(404).json({ error: 'Member not found' });
  const userId = member._id;
  const [vocabularyTotal, applicationsTracked, applicationsApplied, practice, study, quizzes, todos, activity] = await Promise.all([
    VocabEntry.countDocuments(),
    JobApplication.countDocuments({ user: userId }),
    JobApplication.countDocuments({
      user: userId,
      $or: [
        { dateApplied: { $ne: null } },
        { status: { $in: ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'] } },
      ],
    }),
    Attempt.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, attempted: { $sum: 1 }, correct: { $sum: { $cond: ['$correct', 1, 0] } } } },
    ]),
    Session.aggregate([{ $match: { user: userId } }, { $group: { _id: null, seconds: { $sum: '$seconds' } } }]),
    QuizAttempt.aggregate([
      { $match: { user: userId, submittedAt: { $ne: null } } },
      { $project: { score: 1, total: { $size: { $ifNull: ['$questions', []] } } } },
      { $group: { _id: null, completed: { $sum: 1 }, correct: { $sum: '$score' }, total: { $sum: '$total' } } },
    ]),
    PersonalItem.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, total: { $sum: 1 }, completed: { $sum: { $cond: ['$completed', 1, 0] } } } },
    ]),
    ActivityLog.find({ user: userId, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } })
      .sort({ createdAt: -1 }).limit(30).select('page createdAt').lean(),
  ]);
  const practiceStats = practice[0] || { attempted: 0, correct: 0 };
  const quizStats = quizzes[0] || { completed: 0, correct: 0, total: 0 };
  const todoStats = todos[0] || { total: 0, completed: 0 };
  res.json({
    id: member.publicProfileId,
    name: member.name,
    bio: member.bio || '',
    profilePicture: member.profilePicture || '',
    socials: member.socials || {},
    stats: {
      vocabulary: {
        known: (member.vocabKnown || []).length,
        total: vocabularyTotal,
      },
      jobs: { applied: applicationsApplied, tracked: applicationsTracked },
      practice: {
        attempted: practiceStats.attempted,
        correct: practiceStats.correct,
        accuracy: practiceStats.attempted ? Math.round(100 * practiceStats.correct / practiceStats.attempted) : 0,
      },
      quizzes: {
        completed: quizStats.completed,
        accuracy: quizStats.total ? Math.round(100 * quizStats.correct / quizStats.total) : 0,
      },
      studySeconds: study[0]?.seconds || 0,
      todos: { completed: todoStats.completed, total: todoStats.total },
    },
    activity: activity.map(entry => ({ page: entry.page, at: entry.createdAt })),
  });
}));

const applicationStatuses = ['Not applied', 'Interested', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
const validDateOnly = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const validHttpUrl = value => {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); }
  catch { return false; }
};
app.get('/api/personal-items', auth, h(async (req, res) => {
  res.json(await PersonalItem.find({ user: req.uid }).sort({ dueDate: 1, createdAt: -1 }).lean());
}));
app.get('/api/community/todos', auth, h(async (req, res) => {
  const items = await PersonalItem.find()
    .populate('user', 'name publicProfileId')
    .sort({ createdAt: -1 })
    .lean();
  res.json(items.map(item => ({
    id: item._id,
    title: item.title,
    kind: item.kind,
    dueDate: item.dueDate || '',
    completed: item.completed,
    owner: {
      id: item.user?.publicProfileId,
      name: item.user?.name || 'Unknown member',
    },
  })));
}));
app.get('/api/users', auth, h(async (req, res) => {
  const users = await User.find().select('_id publicProfileId name').sort({ name: 1 }).lean();
  res.json(users.map(user => ({ id: user.publicProfileId, name: user.name, isMe: user._id.toString() === req.uid })));
}));
app.get('/api/shared-tasks', auth, h(async (req, res) => {
  const tasks = await SharedTask.find()
    .populate('assignedTo', 'name publicProfileId')
    .populate('createdBy', 'name publicProfileId')
    .sort({ dueDate: 1, createdAt: -1 })
    .lean();
  res.json(tasks.map(task => ({
    id: task._id,
    title: task.title,
    dueDate: task.dueDate,
    completed: task.completed,
    assignee: { id: task.assignedTo?.publicProfileId, name: task.assignedTo?.name || 'Unknown' },
    creator: { id: task.createdBy?.publicProfileId, name: task.createdBy?.name || 'Unknown' },
    canComplete: task.assignedTo?._id.toString() === req.uid,
    canDelete: task.createdBy?._id.toString() === req.uid,
  })));
}));
app.post('/api/shared-tasks', auth, h(async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const assignedProfileId = req.body.assignedTo;
  const dueDate = req.body.dueDate || '';
  if (!title || title.length > 140 || typeof assignedProfileId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assignedProfileId) ||
      (dueDate && !validDateOnly(dueDate)))
    return res.status(400).json({ error: 'Enter a task title, valid assignee, and valid due date' });
  const assignee = await User.findOne({ publicProfileId: assignedProfileId }).select('_id');
  if (!assignee) return res.status(404).json({ error: 'Assignee not found' });
  const task = await SharedTask.create({ title, assignedTo: assignee._id, createdBy: req.uid, dueDate });
  res.status(201).json({ id: task._id });
}));
app.post('/api/shared-tasks/:id/completion', auth, h(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Task not found' });
  if (typeof req.body.completed !== 'boolean') return res.status(400).json({ error: 'Choose a completion status' });
  const task = await SharedTask.findById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.assignedTo.toString() !== req.uid) return res.status(403).json({ error: 'Only the assignee can complete this task' });
  task.completed = req.body.completed;
  await task.save();
  res.json({ ok: true, completed: task.completed });
}));
app.post('/api/shared-tasks/:id/delete', auth, h(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Task not found' });
  const task = await SharedTask.findById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.createdBy.toString() !== req.uid) return res.status(403).json({ error: 'Only the task creator can delete it' });
  await task.deleteOne();
  res.json({ ok: true });
}));
app.post('/api/personal-items', auth, h(async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const kind = req.body.kind;
  const dueDate = req.body.dueDate || '';
  if (!title || title.length > 140 || !['goal', 'daily', 'todo'].includes(kind) ||
      (dueDate && !validDateOnly(dueDate)))
    return res.status(400).json({ error: 'Enter a title (up to 140 characters), item type, and valid date' });
  const item = await PersonalItem.create({ user: req.uid, title, kind, dueDate });
  res.status(201).json(item);
}));
app.post('/api/personal-items/:id/completion', auth, h(async (req, res) => {
  if (typeof req.body.completed !== 'boolean') return res.status(400).json({ error: 'Choose a completion status' });
  const item = await PersonalItem.findOneAndUpdate(
    { _id: req.params.id, user: req.uid },
    { completed: req.body.completed },
    { new: true, runValidators: true },
  );
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
}));
app.post('/api/personal-items/:id/delete', auth, h(async (req, res) => {
  const item = await PersonalItem.findOneAndDelete({ _id: req.params.id, user: req.uid });
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json({ ok: true });
}));
app.get('/api/jobs', auth, h(async (req, res) => {
  const [jobRows, applicationRows] = await Promise.all([
    Job.find().sort({ deadline: 1, company: 1 }).lean(),
    JobApplication.find().populate('user', 'name').lean(),
  ]);
  const applicationsByJob = new Map();
  applicationRows.forEach(application => {
    const key = application.job.toString();
    if (!applicationsByJob.has(key)) applicationsByJob.set(key, []);
    applicationsByJob.get(key).push({
      name: application.user?.name || 'Unknown',
      status: application.status,
      secondaryStatus: application.secondaryStatus,
      dateApplied: application.dateApplied,
      comments: application.comments,
      updatedAt: application.updatedAt,
    });
  });
  res.json(jobRows.map(job => {
    const applications = applicationsByJob.get(job._id.toString()) || [];
    return {
      id: job._id,
      company: job.company,
      applyLink: job.applyLink,
      deadline: job.deadline,
      position: job.position,
      type: job.type,
      applications,
      myApplication: applicationRows.find(application =>
        application.job.toString() === job._id.toString() && application.user?._id.toString() === req.uid
      ) || null,
    };
  }));
}));
app.post('/api/jobs', auth, h(async (req, res) => {
  const { company, applyLink, deadline = '', position, type = '' } = req.body;
  const cleanCompany = typeof company === 'string' ? company.trim() : '';
  const cleanPosition = typeof position === 'string' ? position.trim() : '';
  const cleanType = typeof type === 'string' ? type.trim() : '';
  const cleanLink = typeof applyLink === 'string' ? applyLink.trim() : '';
  const deadlineDate = deadline ? new Date(`${deadline}T00:00:00.000Z`) : null;
  if (!cleanCompany || cleanCompany.length > 120 || !cleanPosition || cleanPosition.length > 150 ||
      cleanType.length > 80 || cleanLink.length > 2000 || !validHttpUrl(cleanLink) ||
      (deadline && !validDateOnly(deadline)))
    return res.status(400).json({ error: 'Enter a company, position, valid HTTP(S) apply link, optional deadline, and type within the listed limits' });
  try {
    const job = await Job.create({ company: cleanCompany, applyLink: cleanLink, deadline: deadlineDate, position: cleanPosition, type: cleanType });
    res.status(201).json({ id: job._id });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That apply link is already on the job board' });
    throw error;
  }
}));
app.post('/api/jobs/:id/application', auth, h(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Job not found' });
  const { status, secondaryStatus = '', dateApplied = '', comments = '' } = req.body;
  if (!applicationStatuses.includes(status) ||
      typeof secondaryStatus !== 'string' || secondaryStatus.length > 120 ||
      typeof comments !== 'string' || comments.length > 1000 ||
      (dateApplied && !validDateOnly(dateApplied)))
    return res.status(400).json({ error: 'Check the application status, date, follow-up status (120 characters), and comments (1000 characters)' });
  if (!(await Job.exists({ _id: req.params.id }))) return res.status(404).json({ error: 'Job not found' });
  const filter = { job: req.params.id, user: req.uid };
  const updates = {
    $set: {
      status, secondaryStatus: secondaryStatus.trim(),
      dateApplied: dateApplied ? new Date(`${dateApplied}T00:00:00.000Z`) : null,
      comments: comments.trim(),
    },
  };
  let application;
  try {
    application = await JobApplication.findOneAndUpdate(filter, updates, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    application = await JobApplication.findOneAndUpdate(filter, updates, { new: true, runValidators: true });
  }
  res.json({ ok: true, id: application._id });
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
  if (day === 10 || sec === 'mock') qs = await Question.aggregate([
    { $match: { module: { $ne: 2 } } }, { $sample: { size: 20 } },
  ]);
  else qs = await Question.find(sec && sec !== 'all' ? { day, section: sec } : { day }).lean();
  res.json(qs.map(({ answer, explain, ...r }) => r));
}));
app.post('/api/answer', auth, h(async (req, res) => {
  const { questionId, choice, seconds } = req.body;
  const q = await Question.findById(questionId);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  const correct = choice === q.answer;
  await Attempt.create({
    user: req.uid, question: q._id, day: q.day, module: q.module || 0,
    section: q.section, correct, seconds: Math.min(+seconds || 0, 1800),
  });
  res.json({ correct, answer: q.answer, explain: q.explain });
}));
app.get('/api/module2/questions', auth, h(async (req, res) => {
  const page = Math.max(1, Math.floor(+req.query.page || 1));
  const limit = Math.min(200, Math.max(1, Math.floor(+req.query.limit || 25)));
  const topic = typeof req.query.topic === 'string' ? req.query.topic.trim() : '';
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  const sort = req.query.sort === 'number-desc' ? { moduleNumber: -1 }
    : req.query.sort === 'topic-asc' ? { topic: 1, moduleNumber: 1 }
      : req.query.sort === 'topic-desc' ? { topic: -1, moduleNumber: 1 } : { moduleNumber: 1 };
  const filter = { module: 2 };
  if (topic) filter.topic = topic;
  if (['multiple-choice', 'quantitative-comparison'].includes(type)) filter.type = type;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ text: { $regex: escaped, $options: 'i' } }, { topic: { $regex: escaped, $options: 'i' } }];
  }
  const [total, rows, topics] = await Promise.all([
    Question.countDocuments(filter),
    Question.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)
      .select('_id sourceId moduleNumber topic type text options').lean(),
    Question.distinct('topic', { module: 2 }),
  ]);
  res.json({
    total, page, limit, topics,
    questions: rows.map(({ _id, sourceId, moduleNumber, topic: questionTopic, type: questionType, text, options }) => ({
      id: _id, number: moduleNumber || Number(sourceId.slice('module2-'.length)),
      topic: questionTopic, type: questionType, text, options,
    })),
  });
}));
app.get('/api/module2/progress', auth, h(async (req, res) => {
  const [total, attempts] = await Promise.all([
    Question.countDocuments({ module: 2 }),
    Attempt.find({ user: req.uid, module: 2 }).sort({ createdAt: -1, _id: -1 }).select('question correct').lean(),
  ]);
  const latest = new Map();
  attempts.forEach(attempt => {
    const id = attempt.question.toString();
    if (!latest.has(id)) latest.set(id, attempt.correct);
  });
  const correct = [...latest.values()].filter(Boolean).length;
  res.json({
    total, attempted: latest.size, correct,
    accuracy: latest.size ? Math.round(correct * 100 / latest.size) : 0,
  });
}));
app.post('/api/session', auth, h(async (req, res) => {
  const { day, section, seconds, correct, total } = req.body;
  await Session.create({ user: req.uid, day, section, seconds: Math.min(+seconds || 0, 14400), correct, total });
  res.json({ ok: true });
}));

app.get('/api/stats', auth, h(async (req, res) => {
  const uid = oid(req.uid), today = new Date(); today.setHours(0, 0, 0, 0);
  const [bySec, tot, td, u, vocabTotal] = await Promise.all([
    Attempt.aggregate([{ $match: { user: uid } }, { $group: { _id: '$section', attempted: { $sum: 1 }, correct: { $sum: { $cond: ['$correct', 1, 0] } }, seconds: { $sum: '$seconds' } } }]),
    Session.aggregate([{ $match: { user: uid } }, { $group: { _id: null, sec: { $sum: '$seconds' }, n: { $sum: 1 } } }]),
    Session.aggregate([{ $match: { user: uid, createdAt: { $gte: today } } }, { $group: { _id: null, sec: { $sum: '$seconds' } } }]),
    User.findById(uid),
    VocabEntry.countDocuments(),
  ]);
  const sections = {}; bySec.forEach(x => sections[x._id] = x);
  res.json({ sections, totalSeconds: tot[0]?.sec || 0, sessions: tot[0]?.n || 0, todaySeconds: td[0]?.sec || 0, vocab: { known: u.vocabKnown.length, total: vocabTotal } });
}));

app.get('/api/vocab', auth, h(async (req, res) => {
  const [u, entries] = await Promise.all([
    User.findById(req.uid).select('vocabKnown').lean(),
    VocabEntry.find().sort({ word: 1 }).lean(),
  ]);
  res.json(entries.map(entry => ({
    w: entry.word, m: entry.meaning, e: entry.practiceLine || entry.memoryNote,
    lists: entry.lists || [], picture: entry.picture || '',
    known: (u?.vocabKnown || []).includes(entry.word),
  })));
}));
app.post('/api/vocab', auth, h(async (req, res) => {
  await User.updateOne({ _id: req.uid }, req.body.known ? { $addToSet: { vocabKnown: req.body.w } } : { $pull: { vocabKnown: req.body.w } });
  res.json({ ok: true });
}));
app.get('/api/vocabulary', auth, h(async (req, res) => {
  const [u, entries] = await Promise.all([
    User.findById(req.uid).select('vocabKnown').lean(),
    VocabEntry.find().sort({ word: 1 }).lean(),
  ]);
  res.json(entries.map(entry => ({
    id: entry._id,
    word: entry.word,
    meaning: entry.meaning,
    practiceLine: entry.practiceLine,
    memoryNote: entry.memoryNote,
    importance: entry.importance,
    lists: entry.lists || [],
    picture: entry.picture || '',
    tags: entry.tags,
    known: (u?.vocabKnown || []).includes(entry.word),
  })));
}));
app.post('/api/vocabulary', auth, h(async (req, res) => {
  const { word, meaning, practiceLine = '', memoryNote = '', importance = 3, tags = [] } = req.body;
  if (typeof word !== 'string' || !word.trim() || word.trim().length > 100 ||
      typeof meaning !== 'string' || !meaning.trim() || meaning.trim().length > 500)
    return res.status(400).json({ error: 'Enter a word (up to 100 characters) and meaning (up to 500 characters)' });
  if (![practiceLine, memoryNote].every(value => typeof value === 'string') ||
      practiceLine.length > 500 || memoryNote.length > 500 ||
      !Number.isInteger(importance) || importance < 1 || importance > 5 ||
      !Array.isArray(tags) || tags.length > 10 || tags.some(tag => typeof tag !== 'string' || !tag.trim() || tag.length > 40))
    return res.status(400).json({ error: 'Check the practice line, memory note, importance (1-5), and tags' });
  try {
    const entry = await VocabEntry.create({
      word: word.trim(), wordKey: word.trim().toLowerCase(), meaning: meaning.trim(), practiceLine: practiceLine.trim(),
      memoryNote: memoryNote.trim(), importance, tags: [...new Set(tags.map(tag => tag.trim()))], creator: req.uid,
    });
    res.status(201).json({ id: entry._id });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That word is already in the shared vocabulary' });
    throw error;
  }
}));

const quizEnd = quiz => new Date(new Date(quiz.scheduledAt).getTime() + quiz.durationMinutes * 60000);
const quizSubmissionGraceMs = 10_000;
const shuffled = values => {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
const quizStatus = quiz => {
  const now = Date.now(), start = new Date(quiz.scheduledAt).getTime(), end = quizEnd(quiz).getTime();
  return now < start ? 'upcoming' : now < end ? 'live' : 'ended';
};
app.get('/api/quiz-sets', auth, h(async (req, res) => {
  const sets = await QuizSet.find().sort({ scheduledAt: 1 }).populate('creator', 'name').lean();
  const attempts = await QuizAttempt.find({ user: req.uid }).select('quizSet submittedAt score').lean();
  const own = new Map(attempts.map(attempt => [attempt.quizSet.toString(), attempt]));
  res.json(sets.map(quiz => {
    const kind = quiz.kind || 'vocabulary';
    const itemCount = kind === 'module2' ? quiz.questions.length : quiz.words.length;
    const attempt = own.get(quiz._id.toString());
    return {
      id: quiz._id, title: quiz.title, description: quiz.description, scheduledAt: quiz.scheduledAt,
      endsAt: quizEnd(quiz), durationMinutes: quiz.durationMinutes, kind, itemCount,
      itemLabel: kind === 'module2' ? 'questions' : 'words', wordCount: quiz.words?.length || itemCount,
      creator: quiz.creator?.name || 'Unknown', status: quizStatus(quiz),
      myAttempt: attempt ? { submitted: Boolean(attempt.submittedAt), score: attempt.score } : null,
    };
  }));
}));
app.post('/api/quiz-sets', auth, h(async (req, res) => {
  const { title, description = '', scheduledAt, durationMinutes } = req.body;
  const kind = req.body.kind || 'vocabulary';
  const itemIds = kind === 'module2' ? req.body.questionIds : req.body.wordIds;
  const date = new Date(scheduledAt);
  if (!['vocabulary', 'module2'].includes(kind) ||
      typeof title !== 'string' || !title.trim() || title.length > 120 ||
      typeof description !== 'string' || description.length > 500 ||
      !Array.isArray(itemIds) || itemIds.length < 2 || itemIds.length > 30 ||
      !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 180 ||
      !Number.isFinite(date.getTime()) || date.getTime() <= Date.now())
    return res.status(400).json({ error: 'Enter a title, 2-30 quiz items, a future start time, and a 1-180 minute duration' });
  if (itemIds.some(id => !mongoose.isValidObjectId(id)) || itemIds.length !== new Set(itemIds).size)
    return res.status(400).json({ error: 'Choose distinct valid items for the quiz' });
  const collection = kind === 'module2' ? Question : VocabEntry;
  const filter = kind === 'module2' ? { _id: { $in: itemIds }, module: 2 } : { _id: { $in: itemIds } };
  const items = await collection.find(filter).select('_id').lean();
  if (items.length !== new Set(itemIds).size)
    return res.status(400).json({ error: 'One or more selected quiz items are invalid' });
  const quiz = await QuizSet.create({
    title: title.trim(), description: description.trim(), kind,
    ...(kind === 'module2' ? { questions: itemIds } : { words: itemIds }),
    scheduledAt: date, durationMinutes, creator: req.uid,
  });
  res.status(201).json({ id: quiz._id });
}));
app.get('/api/quiz-sets/:id', auth, h(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Quiz not found' });
  const quiz = await QuizSet.findById(req.params.id)
    .populate('creator', 'name').populate('words', 'word').populate('questions', 'topic').lean();
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  const kind = quiz.kind || 'vocabulary';
  const items = kind === 'module2' ? quiz.questions : quiz.words;
  const [attempts, myAttempt] = await Promise.all([
    QuizAttempt.find({ quizSet: quiz._id, submittedAt: { $ne: null } }).sort({ score: -1, elapsedSeconds: 1 }).lean(),
    QuizAttempt.findOne({ quizSet: quiz._id, user: req.uid }).select('score submittedAt').lean(),
  ]);
  const users = await User.find({ _id: { $in: attempts.map(attempt => attempt.user) } }).select('name').lean();
  const names = new Map(users.map(user => [user._id.toString(), user.name]));
  const status = quizStatus(quiz);
  const wordNames = new Map(quiz.words.map(word => [word._id.toString(), word.word]));
  res.json({
    id: quiz._id, title: quiz.title, description: quiz.description, scheduledAt: quiz.scheduledAt,
    endsAt: quizEnd(quiz), durationMinutes: quiz.durationMinutes, status,
    kind, creator: quiz.creator?.name || 'Unknown',
    items: items.map(item => kind === 'module2' ? item.topic : item.word),
    words: quiz.words.map(word => word.word),
    myAttempt: myAttempt ? { score: myAttempt.score, submitted: Boolean(myAttempt.submittedAt) } : null,
    leaderboard: attempts.map((attempt, index) => ({
      rank: index + 1, name: names.get(attempt.user.toString()) || 'Unknown',
      score: attempt.score, total: attempt.questions.length,
      seconds: attempt.elapsedSeconds,
    })),
    reports: status === 'ended' ? attempts.map(attempt => ({
      name: names.get(attempt.user.toString()) || 'Unknown',
      score: attempt.score,
      total: attempt.questions.length,
      seconds: attempt.elapsedSeconds,
      questions: attempt.questions.map((question, index) => ({
        question: question.prompt || wordNames.get(question.entry?.toString()) || `Question ${index + 1}`,
        selectedAnswer: question.choice >= 0 ? question.options[question.choice] : null,
        correctAnswer: question.options[question.correctIndex] ?? null,
        correct: question.choice === question.correctIndex,
      })),
    })) : [],
  });
}));
app.post('/api/quiz-sets/:id/start', auth, h(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Quiz not found' });
  const quiz = await QuizSet.findById(req.params.id).populate('words').populate('questions').lean();
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  let attempt = await QuizAttempt.findOne({ quizSet: quiz._id, user: req.uid });
  if (attempt?.submittedAt) return res.status(409).json({ error: 'You already submitted this quiz' });
  if (quizStatus(quiz) === 'upcoming') return res.status(403).json({ error: 'This quiz has not started yet' });
  if (quizStatus(quiz) === 'ended') return res.status(410).json({ error: 'This quiz has ended' });
  if (!attempt) {
    const kind = quiz.kind || 'vocabulary';
    if (kind === 'module2') {
      attempt = await QuizAttempt.create({
        quizSet: quiz._id, user: req.uid,
        questions: quiz.questions.map(question => {
          const options = shuffled(question.options.map((text, index) => ({ text, index })));
          return {
            prompt: question.text, options: options.map(option => option.text),
            correctIndex: options.findIndex(option => option.index === question.answer), choice: -1,
          };
        }),
      });
    } else {
      const distractors = await VocabEntry.find({ _id: { $nin: quiz.words.map(word => word._id) } }).select('meaning').lean();
    attempt = await QuizAttempt.create({
      quizSet: quiz._id, user: req.uid,
      questions: quiz.words.map(word => {
        const choices = [...new Set([word.meaning, ...shuffled(distractors).slice(0, 3).map(item => item.meaning)])];
        while (choices.length < Math.min(4, quiz.words.length + 1)) choices.push('None of the above');
        const options = shuffled(choices);
        return { entry: word._id, options, correctIndex: options.indexOf(word.meaning), choice: -1 };
      }),
    });
    }
  }
  const end = quizEnd(quiz);
  res.json({
    attemptId: attempt._id, endsAt: end, submitted: Boolean(attempt.submittedAt),
    questions: attempt.questions.map(question => ({
      word: question.entry ? quiz.words.find(word => word._id.equals(question.entry))?.word : undefined,
      prompt: question.prompt,
      options: question.options, choice: question.choice,
    })),
  });
}));
app.post('/api/quiz-sets/:id/submit', auth, h(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Quiz not found' });
  const quiz = await QuizSet.findById(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  const attempt = await QuizAttempt.findOne({ quizSet: quiz._id, user: req.uid });
  if (!attempt) return res.status(400).json({ error: 'Start the quiz before submitting' });
  if (attempt.submittedAt) return res.json({ score: attempt.score, total: attempt.questions.length });
  if (Date.now() > quizEnd(quiz).getTime() + quizSubmissionGraceMs)
    return res.status(410).json({ error: 'The quiz deadline has passed' });
  const answers = req.body.answers;
  if (!Array.isArray(answers) || answers.length !== attempt.questions.length ||
      answers.some((choice, index) => !Number.isInteger(choice) || (choice !== -1 && (choice < 0 || choice >= attempt.questions[index].options.length))))
    return res.status(400).json({ error: 'Submit one valid answer for each question' });
  attempt.questions.forEach((question, index) => { question.choice = answers[index]; });
  attempt.score = attempt.questions.filter(question => question.choice === question.correctIndex).length;
  attempt.elapsedSeconds = Math.max(1, Math.round((Date.now() - new Date(attempt.createdAt).getTime()) / 1000));
  attempt.submittedAt = new Date();
  await attempt.save();
  res.json({ score: attempt.score, total: attempt.questions.length });
}));

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is not set. Add it to your .env file or environment variables.');
  process.exit(1);
}

require('./extras')(app, { auth, h, oid, Attempt, Question, Session });
require('./cs')(app, { auth, h, oid });

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const usersWithoutPublicProfileId = await User.find({
    $or: [
      { publicProfileId: { $exists: false } },
      { publicProfileId: null },
      { publicProfileId: '' },
    ],
  }).select('_id').lean();
  for (const user of usersWithoutPublicProfileId) {
    await User.collection.updateOne(
      { _id: user._id, $or: [{ publicProfileId: { $exists: false } }, { publicProfileId: null }, { publicProfileId: '' }] },
      { $set: { publicProfileId: randomUUID() } },
    );
  }
  await Job.bulkWrite(jobs.map(job => ({
    updateOne: {
      filter: { applyLink: job.applyLink },
      update: { $setOnInsert: { ...job, deadline: job.deadline ? new Date(`${job.deadline}T00:00:00.000Z`) : null } },
      upsert: true,
    },
  })));
  await VocabEntry.bulkWrite(vocab.map(entry => ({
    updateOne: {
      filter: { wordKey: entry.w.toLowerCase() },
      update: {
        ...(entry.lists?.length ? { $set: { lists: entry.lists, picture: entry.picture || '' } } : {}),
        $setOnInsert: {
          word: entry.w, wordKey: entry.w.toLowerCase(), meaning: entry.m,
          practiceLine: entry.e, memoryNote: '', importance: 3,
          ...(!entry.lists?.length ? { lists: [], picture: '' } : {}),
          tags: entry.lists?.length ? ['GRE', 'GregMAT'] : ['IBA', 'High-level vocab'],
        },
      },
      upsert: true,
    },
  })));
  if (process.argv.includes('--reseed')) await Question.deleteMany({});
  if (!(await Question.countDocuments())) { await Question.insertMany(questions); console.log('Seeded', questions.length, 'questions'); }
  await Question.bulkWrite(module2Questions.map(question => ({
    updateOne: {
      filter: { sourceId: question.sourceId },
      update: { $set: question },
      upsert: true,
    },
  })));
  app.listen(process.env.PORT || 4178, () => console.log(`Running on port ${process.env.PORT || 4178}`));
}).catch(e => { console.error(e); process.exit(1); });
