# IBA MBA Prep

Login · Dashboard · Section-wise scores · 10-day plan · Timed practice · Vocab flashcards. Node + Express + MongoDB.

## Deploy on Render
1. Create a free MongoDB Atlas cluster, make a DB user, allow network access `0.0.0.0/0`, copy the connection string.
2. Push this folder to GitHub. In Render choose **New → Web Service** (or Blueprint, using render.yaml).
3. Build: `npm install` · Start: `node server.js`
4. Environment variables: `MONGODB_URI` (your Atlas string) and `JWT_SECRET` (any long random text).
5. Open the URL, sign up, and study. Questions are seeded automatically on first start.

## Run locally

1. Install Node.js 18 or newer.
2. Create a `.env` file in the project folder with your MongoDB connection string and a JWT secret. Use `.env.example` as a template. You can use a local MongoDB server or MongoDB Atlas.
3. In PowerShell, install dependencies and start the app:

```
npm.cmd install
npm.cmd start
```

In Command Prompt, use `npm install` and `npm start`. The app runs at `http://localhost:3000` unless `PORT` is set in `.env`. If PowerShell says running `npm.ps1` is disabled, use the `npm.cmd` commands above.

If startup reports a MongoDB connection error, check that `MONGODB_URI` is correct and that your database is running and reachable. For Atlas, allow your current IP in the cluster's network access settings.

## Community progress
Progress sharing is private by default. From the dashboard, users can opt in to show their display name, 10-day plan completion, question accuracy, section scores, and study time to signed-in users. Email addresses and passwords are never shared. Open **Community** in the navigation to see opted-in progress.

## Add more questions
Edit `questions` in `data.js` using `q(day, 'math'|'english'|'analytical', topic, text, [options], correctIndex, explanation)`, then run `node server.js --reseed` once (or set the start command to that for one deploy). Day 10 draws 20 random questions from all days.
