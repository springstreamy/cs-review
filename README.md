# חזרה למבחן ראשון במדעי המחשב

Review app for the first 10th-grade CS exam (C#): input, output, variables, trace tables.
Built from the class review deck and the practice sheet. Each topic has a short explanation, a worked example and a quiz.

Same setup as the other apps: plain HTML/CSS/JS with no build step, installable as an app (PWA), hosted on GitHub Pages.
No login or server: progress is kept on the device (localStorage).

## Topics
1. Variables, types and assignment
2. Input and output (`Console.ReadLine`, `int.Parse`, `Write` vs `WriteLine`)
3. Arithmetic expressions and types (integer division, `%`)
4. Trace tables
5. Swapping values and helper variables
6. Writing a program from a word problem
7. "What is the goal of this code?" and "give an input for this output"

Plus a final exam: 2 random questions from each topic.

## Files
| | |
|---|---|
| `content.js` | all text: explanations, examples, quiz questions. Edit here to change content. |
| `app.js` | the app: routing, step-through examples, quiz engine (multiple choice, typed answer, fill-in trace table, order the lines) |
| `styles.css`, `index.html` | layout |
| `sw.js`, `manifest.json`, `icon-*.png` | install-as-app and offline support. Bump `CACHE` in `sw.js` after changes. |

## Run locally
`python -m http.server 8765` in this folder, then open http://127.0.0.1:8765
