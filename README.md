# The Pursuit of Lifelong Learning

The pursuit of lifelong learning is one of the most valuable mindsets anyone can have, and it matters even more as
new technology keeps changing the field. This course teaches the foundations of computer science, software
engineering, and AI, so you have the base you need to keep learning on your own.

It's a free, self-paced course that runs in your browser. Every lesson has interactive diagrams, practice problems
with instant feedback, and links to the original course material it draws from.

## Start learning

> [!NOTE]
> This project is still a work in progress.

No install or account needed:

1. Download or clone this repo.
2. Open `index.html` in your browser.

Your progress (XP, streaks, achievements, solved problems) is saved in your browser's local storage, so it stays
on your machine.

## Keeping it going

A few minutes a day beats a long weekend, so the course map has a **Today** section:

- **Review**: questions you've answered come back days and weeks later, just before you'd forget them.
- **Stage checks**: seven questions from a whole stage, mixed, so you have to choose the method yourself. They're below
  each stage's lessons.
- **Daily trace**: one short program a day. Work out what it prints in three tries.
- **Streaks with rest days**: one answer keeps your streak, rest days cover the days you miss, and a comeback brings back
  a lost streak.
- **Goals, quests, levels, and fact cards**, if you like that sort of thing. If you don't, quiet mode hides them.

The settings button in the top bar also has a daily calendar reminder and a backup of your progress.
[TEACHING.md](TEACHING.md) explains why each of these is here, and what we left out.

## Make it yours

The palette button in the top bar has 22 themes:

- **Classic**: notebook (follows your device), day, night
- **Video games**: 8-bit, handheld, arcade, fantasy quest
- **Anime**: cherry blossom, training arc, manga page, starlight
- **Sci-fi and tech**: neon city, synthwave, terminal, deep space, blueprint
- **Cozy and calm**: cozy café, forest, old library
- **Sports and focus**: match day, high contrast (light and dark)

Most also rename your levels and change the sounds. "A different one every day" picks for you.

## What's in it

The course is split into 19 stages, numbered from 0, built from what top university programs have in common (Harvard CS50, MIT,
Stanford, CMU, Berkeley). Each lesson builds on the ones before it.

| Stage | Topic | Status |
|---|---|---|
| 0 | Getting set up | 4 lessons |
| 1 | How computers work | 5 lessons |
| 2 | Programming with abstraction | 5 lessons |
| 3 | Data structures and algorithms | 8 lessons |
| 4 | Computer systems | 6 lessons |
| 5 | Operating systems and concurrency | 6 lessons |
| 6 | Networks and the web | 6 lessons |
| 7 | Databases | 6 lessons |
| 8 | The engineer's toolkit | 8 lessons |
| 9 | Software design and architecture | 6 lessons |
| 10 | Distributed systems and the cloud | 6 lessons |
| 11 | Security | 6 lessons |
| 12 | Math for machine learning | 6 lessons |
| 13 | Machine learning | 6 lessons |
| 14 | Deep learning | 6 lessons |
| 15 | Language models | 7 lessons |
| 16 | Building with AI | 6 lessons |
| 17 | Working with AI | 5 lessons |
| 18 | Where AI is heading | Coming soon |

## How it's built

A plain static site with no build step and no dependencies: HTML, CSS, and JavaScript.

- `index.html`: the dashboard and course map.
- `assets/curriculum.js`: the list of stages and lessons.
- `assets/progress.js`: XP, streaks, and achievements.
- `assets/engage.js`: rest days, reviews, quests, levels, and the daily trace; `assets/today.js` draws them.
- `assets/theme.js` and `assets/themes.css`: the themes. A new one takes a line in the first and a block in the second.
- `review.html` and `trace.html`: the daily review and the daily trace; `check.html`: seven mixed questions from one stage.
- `assets/shell.js`: the in-browser practice terminal (a simulated shell and Git) used by stages 0 and 8.
- `assets/alice.js`: the text of *Alice's Adventures in Wonderland*, for the word predictor in lesson 89.
- `assets/charts.js`: sliders, lines, and bars for the widgets in the business lessons.
- `glossary.html` and `formulas.html`: the business course's words and calculations, from `assets/glossary.js` and `assets/formulas.js`.
- `assets/courses.js`: the course tabs, and the business course's stages and challenges.
- `lessons/`: one HTML file per software lesson; `business/`: the same for the business course.
- `tests/`: run with `node --test`.
- Each lesson ends with optional challenge questions (stage 0 and new lessons so far). They don't block finishing a lesson, but
  solving them turns the lesson's ring on the course map from plain to gold, and there are achievements for
  clearing a stage's challenges and every challenge in the course.
- `TEACHING.md`: how lessons teach, and the learning research behind it (practice by recall, teach before
  testing, explore first only when nothing is graded, challenges last).

## Business and finance

A second course, on its own tab of the course map. It starts with the business side of software and moves on to money,
banking, and careers. It teaches how things work; it isn't personal financial, tax, or legal advice.
[business/PLAN.md](business/PLAN.md) lists what each lesson teaches, three ways through the course, and what has to be checked every year.

| Stage | Topic | Status |
|---|---|---|
| 1 | How a software business works | 4 lessons |
| 2 | Reading the numbers | 5 lessons |
| 3 | Marketing and sales | 6 lessons |
| 4 | Money over time | 4 lessons |
| 5 | Your own money | 7 lessons |
| 6 | Investing | 7 lessons |
| 7 | How banks work | 7 lessons |
| 8 | Getting ahead at work | 7 lessons |
| 9 | What a company is worth | 6 lessons |
| 10 | The wider economy | 7 lessons |
| 11 | Strategy and starting something | 7 lessons |

## Found a mistake?

Accuracy matters here. If you find a wrong fact, a broken link, or a bug, please open an issue.

## License

Licensed under [Creative Commons Attribution 4.0](LICENSE) (CC BY 4.0). You may share and adapt anything in this
repo, including for commercial use, as long as you give credit, link to this repo, and note any changes you made.
