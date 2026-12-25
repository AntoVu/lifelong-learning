# How lessons teach

The rules every lesson follows, and the learning research behind them. Read this before writing or revising a
lesson. Each rule names its evidence; the full references are at the bottom.

## The core idea

Learning happens when you have to think about something and then pull it back out of memory. Reading feels
productive but sticks poorly. Practice, feedback, and coming back later are what make knowledge last. Working
memory is small, so a lesson should spend it on the idea being taught, not on decoding something unexplained.

## Rules

### 1. Teach it before you test it
A graded question (`.problem`, `.mcq`, a terminal task) only uses ideas, commands, and syntax that this lesson or
an earlier one has already explained. Novices learn best from explicit guidance and worked examples; asking them
to discover something with no help overloads working memory and teaches less (Sweller 1988; Kirschner, Sweller &
Clark 2006). New names inside a scenario (a file called `report.txt`, a function called `shipping_cost`) are
fine. A new *concept* that only the solution explains is not: move the explanation into the section before the
question.

### 2. Explore first, but only if nothing is graded
The interactive centerpiece at the top may come before the explanation. Trying a problem before being taught can
help adult learners understand a concept more deeply, as long as instruction that builds on the attempt follows
(Kapur 2008; Sinha & Kapur 2021). So the centerpiece must be safe to fail at:
- It says what to click or try, in one or two sentences, so a learner can start without knowing anything.
- Nothing is graded on first sight. Tasks that need knowledge from later in the lesson say so plainly ("you aren't
  meant to know these yet; read on and come back") and link to the section that teaches them (`learn: '#id'`
  for terminal tasks).
- The sections below refer back to it, so the early fumbling turns into understanding.

### 3. Order practice from easy to hard; challenges go last
Within a section, the first question checks the idea just taught, directly. Harder questions that combine ideas or
need a leap belong in the optional Challenge section at the end of the lesson (see "Challenge questions" below),
so a learner never hits a wall in the first minutes. Struggle is useful when it's a "desirable difficulty" the
learner can overcome with what they know (Bjork 1994), not when it's a gap in the teaching.

### 4. Practice by recalling, often
Answering questions from memory beats rereading by a wide margin (Roediger & Karpicke 2006). Dunlosky et al.
(2013) reviewed ten study techniques and rated only two as high utility: practice testing and spaced practice.
So every section ends with at least one question, and the "What to remember" list is a recall check, not a
summary to reread. Free-response questions (type the answer) make you recall more than multiple choice does;
use both.

### 5. Feedback explains, it doesn't just grade
Feedback works best when it says what's wrong and how to close the gap (Hattie & Timperley 2007). Every wrong
multiple-choice option gets a `data-why` that names the specific misconception. Every solution explains the
reasoning, not just the answer. Every question, multiple choice included, has a hint that points at the next step
(often by naming the section to reread) instead of giving the answer away. "Show answer" appears after two wrong
tries and asks for confirmation first, nudging the learner back to the hint: the effort of retrieving is the part
that builds memory, and a shown answer earns no XP.

### 6. Show a worked example, then fade it
Studying a fully worked example and then solving a similar problem beats solving problems cold, for beginners
(the worked-example effect; Sweller 1988). Then remove steps gradually until the learner does the whole thing
(Atkinson, Renkl & Merrill 2003). In practice: walk through one example in the text (or step through it in a
widget), then ask for a similar one with a hint, then one without.

### 7. Match the learner's level
Guidance that helps a beginner gets in an expert's way (the expertise reversal effect; Kalyuga et al. 2003). The
learner is a third-year software engineering student: move quickly through what they likely know, and go
slower, with more examples, on what's genuinely new. Stage 0 assumes nothing.

### 8. Come back to earlier ideas
Memory lasts longer when practice is spread out over days instead of crammed (Cepeda et al. 2006), and mixing
kinds of problems teaches you to choose the right method, not just apply the one you just read about (Rohrer &
Taylor 2007). Lessons should reuse ideas from earlier lessons by name ("the stack from lesson 5"), and questions
may draw on earlier lessons as long as rule 1 holds.

### 9. Words and pictures together, with nothing extra
People learn more from a diagram plus explanation than from either alone, and less when the page has decorative
material that competes for attention (Mayer, *Multimedia Learning*). Every diagram explains something the text
refers to. No decorative motion, no images that are only decoration. Themes may dress up the page around a lesson, but
diagrams keep their meaning and contrast in every one. For that, use the variables in `assets/style.css` for colors,
and `:root[data-scheme="dark"]` (not `prefers-color-scheme`) for anything that must differ in the dark.

### 10. Real stakes
Each lesson ends with a true story where the idea mattered ("When this goes wrong"). Concrete, verified cases make
abstract rules memorable and show why they matter. Never invent or embellish details.

## The business course
The same rules apply, with a few of its own:
- **Start from what the learner knows.** They know software, so examples are software companies, and new terms are tied
  to work they've seen: a slow query is a cost of revenue, a login feature is a pricing decision.
- **Every idea ends in a number they can work out.** Contribution, churn, break-even. Made-up numbers are labeled as such.
- **Date anything that changes.** Model prices, tax limits, and interest rates go out of date. Teach the principle, use
  round made-up figures for practice, and put a year and a source on real ones.
- **Facts, estimates, and opinions are labeled.** An analyst's guess is called one, and so is a judgment about careers.
- **Explain, don't advise.** Show how to compare a loan or a fund, and what it depends on. Don't say which to pick.

A business lesson goes in `business/`, links back to `../index.html#business`, and is listed in `assets/courses.js` with
its challenge ids. Its stage gets its achievements by itself once every lesson in it has an `href`.

## Coming back tomorrow
A lesson only sticks if the learner returns to it (rule 8), so the course borrows what popular apps do to bring people
back the next day. Each tactic is kept only in a form that also helps learning. The logic is in `assets/engage.js`,
the screens in `assets/today.js`.

| What popular apps do | Why it works | What we do with it |
|---|---|---|
| Streaks (Duolingo, Snapchat) | A visible chain is worth protecting. Duolingo reports that learners with a 7-day streak are 2.4 times as likely to return the next day | One answer a day keeps the streak. The daily goal is separate: Duolingo saw better 14-day retention after splitting the two |
| Streak freezes and repairs | A broken streak makes people quit; being able to repair it softens that (Silverman & Barasch 2023) | Five learning days earn a rest day, used automatically. After a longer gap, eight answers bring the streak back. Never for sale |
| Something waiting for you | An open task pulls | Questions come back 1, 3, 7, 16, 35, and 90 days later, ten at a time at most. This is also the best-supported study method we have (rules 4 and 8) |
| One puzzle a day (Wordle) | Scarcity, a shared puzzle, a result to share | The daily trace: one short program, three tries |
| Quests and variable rewards | Small, clear aims, and a little surprise | Three quests a day, all of them learning, and a random fact card for reaching the goal |
| Levels and progress bars | People speed up as a goal gets close | Early levels come quickly; a started lesson shows how much is done |
| Autoplay | The next step takes no decision | A finished lesson offers the next one |
| Reminders | A cue starts a habit | A calendar event tied to something the learner already does |

What we leave out, on purpose:
- **No guilt.** No sad mascots, no "you're about to lose everything", no invented rivals on a leaderboard.
- **No endless session.** When the goal is reached, the page says that stopping is a good choice.
- **No XP without thinking.** Shown answers still earn nothing, and a review pays only when the question is due.
- **No lock-in.** Quiet mode in the settings hides all of it and leaves the lessons, reviews, and traces.

Nothing here interrupts a question: celebrations come after an answer, and motion respects the reduced-motion setting.

A question joins the reviews when it's answered, unless its wording points at something else on the page ("the widget",
"above", "Practice 2"). `node tools/index-questions.js` rebuilds the list in `assets/questions.js`; it's optional, since
new lessons work without it. To add a daily trace or a fact card, append to `assets/traces.js` or `assets/cards.js`.

## Challenge questions
Every lesson ends with an optional **Challenge** section: two harder questions, just before the finish block.
Stage 0 is done; stages 1 to 8 are still to do, and new stages get them as they're written.

What makes a good challenge:
- It **combines** two or more ideas from the lesson (or this lesson and an earlier one), or makes the learner trace
  several steps in their head. It is not a trick, and not a fact the lesson never taught: rule 1 still holds.
- It's answerable from the lesson alone, and ideally checkable in the lesson's widget or terminal.
- It looks like a real situation: a log to investigate, a command sequence to trace, a bug to explain.
- Prefer free response (`.problem`), because elimination makes multiple choice too easy. Accept every correct
  form in `data-answer`.
- It has a hint that names the ideas to combine or the first step, and a solution that walks through every step
  and says why it matters in practice.
- Verify the answer by running the real thing (bash, git, Python, SQLite) and the simulator when there is one.

Markup and wiring:
- `<h2 id="challenge">Challenge</h2>`, a one-paragraph intro (optional, harder on purpose, use the hint, the
  achievement), then `<div class="problem challenge" data-id="<prefix>-c1" ...>` with `<span class="qtag">Challenge</span>`.
  Add "Challenge" to the table of contents.
- Challenges don't block the finish button and don't affect "Clean sheet".
- Add the IDs to `CHALLENGES['<lesson id>']` in `assets/progress.js`; the test in `tests/progress.test.js` fails
  until the registry matches the lessons. Once every lesson in a stage is registered, the stage gets its challenge
  achievement ("Stage N challenger"). "Up for any challenge" unlocks once every lesson in every stage has
  challenges and all are solved without showing answers.
- On the course map, a lesson's number gets a plain ring when it's finished and a gold double ring ("Mastered")
  when it's finished and every challenge is solved without showing the answer. A stage whose lessons are all
  mastered gets a gold dot. Revealed answers never count, so the gold ring always means the learner did the work.

## Checklist for a new or revised lesson
- [ ] The centerpiece explains how to start in a sentence or two, and nothing on it is graded before it's taught
      (or it says to come back, with links).
- [ ] Every question's concepts appear earlier in the lesson or in an earlier lesson.
- [ ] Each section: explanation, then a diagram or example, then at least one question that checks it directly.
- [ ] Two challenge questions at the end, registered in `CHALLENGES`, answers verified by running them.
- [ ] Every question has a hint. Every wrong option has a `data-why`; every solution explains why.
- [ ] At least one worked example before the learner has to produce something similar.
- [ ] Links back to earlier lessons where an idea builds on one.
- [ ] `<script src="../assets/theme.js"></script>` just before the `style.css` link, so the page doesn't flash the default
      theme first. (Without it the page still works; the theme just arrives a moment late.)
- [ ] `node --test` passes. It checks ids, answers, notes on wrong choices, links, and theme colors.

## References
- Atkinson, R. K., Renkl, A., & Merrill, M. M. (2003). Transitioning from studying examples to solving problems:
  Effects of self-explanation prompts and fading worked-out steps. *Journal of Educational Psychology*, 95(4),
  774–783.
- Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. In J. Metcalfe &
  A. Shimamura (Eds.), *Metacognition: Knowing about knowing*. MIT Press.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall
  tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3), 354–380.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students'
  learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4–58.
- Hattie, J., & Timperley, H. (2007). The power of feedback. *Review of Educational Research*, 77(1), 81–112.
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational
  Psychologist*, 38(1), 23–31.
- Kapur, M. (2008). Productive failure. *Cognition and Instruction*, 26(3), 379–424.
- Kirschner, P. A., Sweller, J., & Clark, R. E. (2006). Why minimal guidance during instruction does not work.
  *Educational Psychologist*, 41(2), 75–86.
- Mayer, R. E. (2009). *Multimedia Learning* (2nd ed.). Cambridge University Press.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term
  retention. *Psychological Science*, 17(3), 249–255.
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional
  Science*, 35, 481–498.
- Sinha, T., & Kapur, M. (2021). When problem solving followed by instruction works: Evidence for productive
  failure. *Review of Educational Research*, 91(5), 761–798.
- Silverman, J., & Barasch, A. (2023). On or off track: How (broken) streaks affect consumer decisions. *Journal of
  Consumer Research*, 49(6), 1095–1117.
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science*, 12(2),
  257–285.
- Duolingo's own figures: [Improving the streak](https://blog.duolingo.com/improving-the-streak) and
  [How the streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit). They're company-reported, and
  people who keep streaks may differ from those who don't.
