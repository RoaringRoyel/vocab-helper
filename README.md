# IBA MBA Prep

Login · Dashboard · Section-wise scores · 10-day plan · Timed practice · Shared vocabulary sheet · Scheduled vocabulary and Module 2 quizzes. Node + Express + MongoDB.

## Deploy on Render
1. Create a free MongoDB Atlas cluster, make a DB user, allow network access `0.0.0.0/0`, copy the connection string.
2. Push this folder to GitHub. In Render choose **New → Web Service** (or Blueprint, using render.yaml).
3. Build: `npm install` · Start: `node server.js`
4. Environment variables: `MONGODB_URI` (your Atlas string) and `JWT_SECRET` (any long random text).
5. Open the URL and log in. Questions are seeded automatically on first start.

New account registration is disabled by default, including on Render. To reopen signup later, set `ALLOW_REGISTRATION=true` in the service's environment variables and redeploy. Existing users can continue to log in while registration is disabled.

## Run locally

1. Install Node.js 18 or newer.
2. Create a `.env` file in the project folder with your MongoDB connection string and a JWT secret. Use `.env.example` as a template. You can use a local MongoDB server or MongoDB Atlas.
3. In PowerShell, install dependencies and start the app:

```
npm.cmd install
npm.cmd start
```

In Command Prompt, use `npm install` and `npm start`. The app runs at `http://localhost:4178` unless `PORT` is set in `.env`. If PowerShell says running `npm.ps1` is disabled, use the `npm.cmd` commands above.

To temporarily reopen signup locally, set `ALLOW_REGISTRATION=true` in `.env` and restart the app.

If startup reports a MongoDB connection error, check that `MONGODB_URI` is correct and that your database is running and reachable. For Atlas, allow your current IP in the cluster's network access settings.

## Community progress
The dashboard profile card lets users update their display name, profile photo, bio, LinkedIn, GitHub, Instagram, and website, or change their password after confirming the current password. Bio and social links appear to signed-in users on the Community page; profile photos are shown on the user's dashboard. Email addresses and passwords are never shared.

The **Community** page includes a leaderboard and selectable bar chart for vocabulary words learned, quiz wins, quizzes completed, quiz accuracy, practice questions and accuracy, study time, and study-plan completion. Its **Member to-dos** section shows every member's goals and to-dos with completion status; these are read-only for other members. The **People** section links to public profiles containing each member's display name, profile photo, bio, social links, vocabulary progress, jobs applied, practice and quiz stats, study time, todo completion, and recent page visits. Activity logs are visible to signed-in members, kept for 30 days, and record pages/sections only—not IP addresses or devices. Public profile URLs use generated profile IDs rather than MongoDB ObjectIds. Quiz wins follow the quiz leaderboard ranking (highest score, then fastest time). Email addresses and passwords are not shared.

## All-work dashboard and personal planner
The main dashboard combines study progress, your account profile, personal goals, daily goals, to-dos, upcoming quizzes, insights, and job application summaries. Its month calendar includes planner items, quiz dates, and job deadlines. Quiz tasks are marked complete when you submit the quiz. Planner items are visible read-only to signed-in community members; only their owner can edit or delete them.

You can assign a shared task to another registered user from the dashboard. Shared assignments are visible to all signed-in users; only the assignee can mark a task complete, and only its creator can delete it. The dashboard's completion percentage includes your own tasks, quizzes, and tasks assigned to you. The older `#/job-dashboard` link redirects to the unified dashboard.

## Shared job board
Open **Job board** to browse the seeded opportunities, add a job, and track your own application status, applied date, follow-up status, and comments. Names, statuses, follow-up notes, and comments for tracked applications are visible to signed-in members on the board and main dashboard. Each application record belongs to its user; users can update only their own record. Seeded jobs are added automatically on startup without overwriting existing job details.

## Shared vocabulary and quiz sets
The **Vocab** section includes all 27 GregMAT lists (809 unique words), visual emoji mnemonics, list-by-list known-word progress, searchable/filterable definitions, and flashcard practice. Progress is saved per signed-in user. The shared word bank also supports custom words with a meaning, practice sentence, memory note, importance rating, and tags. Existing and imported seed words are added automatically on startup without overwriting existing meanings.

Open **Quiz sets** and use the sidebar to switch between vocabulary and math quizzes. Each view filters its shared quiz sets and provides a matching timed quiz creator. Quiz start times are entered in the creator's local time; participants see the time in their own local timezone. Anyone signed in can open the shared quiz page when it becomes live, submit one attempt before the quiz deadline, and view the leaderboard ranked by score and completion time.

## Community
The Community page has **Member to-dos** and **People** sections in addition to its progress charts and sortable leaderboard. Signed-in members can see each other's todo completion status and visit public profiles with summary statistics and a 30-day page-visit log. Public profile links use generated IDs, not database ObjectIds; email addresses and passwords are not shown.

## Module 2 practice
Open **Math → Module 2** for a full-width workspace with separate Theory, Practice, and Quiz views in a side navigation. Equations in the 14 theory concepts and 200-question practice bank are typeset with locally served KaTeX, including question options and explanations. The bank includes multiple-choice and quantitative-comparison formats with answer explanations. Search, filter by topic or question type, sort, choose 10/25/50/all per page, track your latest-answer accuracy, and optionally run a 1–180 minute practice timer. The sidebar also opens a GRE-style calculator with basic arithmetic, square root, and memory functions. Create scheduled Module 2 quizzes from selected questions in the Quiz view. Module 2 questions are seeded additively and stay out of daily practice and the 20-question mock pool.

## Add more questions
Edit `questions` in `data.js` using `q(day, 'math'|'english'|'analytical', topic, text, [options], correctIndex, explanation)`, then run `node server.js --reseed` once (or set the start command to that for one deploy). The Module 2 bank is maintained separately in `module2-questions.json` and seeds additively. Day 10 draws 20 random questions from the daily question bank.
