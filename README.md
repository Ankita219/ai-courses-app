# AI Courses portal (practice app for test automation)

A static website (plain HTML, CSS, JavaScript; no build step, no framework, no npm packages).
Everything (users, session, purchases, progress, certificates) is stored in the browser's
`localStorage`, so it works on GitHub Pages and locally. No network calls, no external fonts or libraries.

> **WARNING - NOT SECURE.** Passwords are stored as PLAIN TEXT in `localStorage` and all
> "server" rules run in the browser. This app is for practising test automation only.
> Never enter a real password or real card data.

## Run locally

```
node app/serve.js
```

then open <http://localhost:5175/> (port 5175; set `PORT=...` to change it). The server has no
dependencies and serves `index.html` for directories. On GitHub Pages simply publish the `app/`
folder; all links are relative.

Tests (plain Node, no framework):

```
node app/tests/validators.test.js   # every validation boundary
node app/tests/store.test.js        # sign up / session / purchases / progress / completion logic (fake localStorage)
node app/tests/pdf.test.js          # structure and text of the hand-made certificate PDF
```

## Pages

| Page | Address |
|---|---|
| Start (redirects) | `/` -> `signup/` or `courses/` when logged in |
| Sign up | `signup/` |
| Log in | `login/` |
| Courses | `courses/` |
| Checkout | `checkout/?course=<id>` |
| Course | `course/?course=<id>&lesson=<n>` |
| Certificate | `certificate/?course=<id>` |

Course ids: `ai-basics` ($19), `prompt-engineering` ($39), `ai-software-testing` ($59); 4 lessons each.

## Data (localStorage keys)

| Key | Content |
|---|---|
| `aic_users` | array of `{id, fullName, username, email, password, createdAt}` |
| `aic_session` | `{userId, loginAt, paid:[courseId...], flash:boolean}`; removed on logout. `paid` = courses bought since this login (payment message list), `flash` = "show the one-time payment message on the next Courses load" |
| `aic_purchases` | array of `{userId, courseId, purchasedAt}` |
| `aic_progress` | `{ <userId>: { <courseId>: lastOpenedLesson } }` (drives Resume) |
| `aic_completions` | array of `{userId, courseId, date:"dd/mm/yyyy", certId:"8 digits", completedAt}` |

To reset everything: `localStorage.clear()` in the browser console.

## Features

- Sign up with live validation (messages on blur, then update while typing; "already taken/registered" also while typing); Sign up button disabled until all fields are valid and both checkboxes are ticked.
- Log in (username case-insensitive and not trimmed, password case-sensitive); logged-in users opening Sign up/Log in go to Courses.
- Courses with four card states: Not bought, Not started, In progress (Resume, last opened lesson), Completed (View certificate, Review course).
- One-time payment message (role="status") naming every course bought since login, with a close button (`aria-label="Close message"`).
- Fake checkout: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, any other 16-digit number is invalid; Pay disabled while processing (about 1 second), enabled again after a failure; no double charge.
- Course page: label, progress bar, lesson text, Previous/Next/Finish and exit, non-clickable "All lessons" list, "Start from beginning", "Lesson not found", "not bought" and "Course not found" messages.
- Certificate page (only for the user who completed the course) with a random unique 8-digit ID, completion date dd/mm/yyyy (device time zone, fixed at the click on Finish and exit) and a "Download PDF" button that builds a real one-page PDF in the browser without a library (`Certificate-<id>.pdf`).
- Log out on every logged-in page; session survives refresh; logging out in one tab ends the session in other tabs at their next action or page load.

Notes: text in the PDF uses the standard Helvetica font, so characters outside Latin-1 (for example Cyrillic) appear as `?` in the PDF (they are shown correctly on screen).

## data-testid values

### Sign up (`signup/index.html`)
`header-login`, `signup-title`, `signup-form`, `signup-fullname`, `signup-fullname-hint`, `signup-fullname-error`, `signup-username`, `signup-username-hint`, `signup-username-error`, `signup-email`, `signup-email-error`, `signup-password`, `signup-password-hint`, `signup-password-error`, `signup-confirm`, `signup-confirm-error`, `signup-terms`, `signup-terms-error`, `signup-captcha`, `signup-captcha-error`, `signup-submit`, `signup-submit-hint`, `signup-login-link`

### Log in (`login/index.html`)
`header-signup`, `login-title`, `login-form`, `login-username`, `login-password`, `login-error`, `login-submit`, `login-signup-link`

### Header on logged-in pages (all pages below)
`header-greeting` ("Hello, <full name>"), `logout`, plus `header-courses` (link "My courses" / "Back to courses") on Checkout, Course and Certificate.

### Courses (`courses/index.html`, `courses/courses.js`)
`courses-title`, `courses-banner` (only present right after a payment), `courses-banner-text`, `courses-banner-close`, `courses-list`.
Per course `<id>` in `ai-basics`, `prompt-engineering`, `ai-software-testing`:
`course-card-<id>` (attribute `data-state` = `not-bought` | `not-started` | `in-progress` | `completed`), `course-card-<id>-title`, `course-card-<id>-description`, `course-card-<id>-status` (text: `$19` / `Not started · 4 lessons` / `Lesson X of 4` / `✓ Completed`), `course-card-<id>-price` (inside status, only when not bought), `course-card-<id>-progress` (not shown when not bought; `aria-valuenow` = percent), `course-card-<id>-button` (Buy / Start course / Resume / View certificate), `course-card-<id>-review` (only when completed).

### Checkout (`checkout/checkout.js`)
`checkout-title`, `checkout-summary`, `checkout-form`, `checkout-name`, `checkout-name-error`, `checkout-card-number`, `checkout-card-number-error`, `checkout-expiry`, `checkout-expiry-error`, `checkout-cvv`, `checkout-cvv-error`, `checkout-message` (role="status"), `checkout-processing`, `checkout-error` (decline message), `checkout-pay`, `checkout-not-found`, `checkout-not-found-link`.

### Course (`course/course.js`)
`course-title`, `lesson-label` ("Lesson X of 4"), `lesson-progress` (`aria-valuenow` = percent), `lesson-title` ("Lesson X: <title>"), `lesson-body`, `lesson-prev`, `lesson-next`, `lesson-finish`, `lesson-list`, `lesson-item-1` ... `lesson-item-4`, `lesson-start-over`, `lesson-not-found`, `lesson-not-found-back`, `course-not-bought`, `course-buy-link`, `course-not-found`, `course-not-found-link`.

### Certificate (`certificate/certificate.js`)
`certificate`, `certificate-heading`, `certificate-name`, `certificate-course`, `certificate-date` (text `Completed on: dd/mm/yyyy`), `certificate-id` (text `Certificate ID: 12345678`), `certificate-download`, `certificate-back`, `certificate-denied`, `certificate-denied-link`.

## Messages (exact texts)

Sign up: `Full name is required`, `Username must be 8 to 10 characters`, `This username is already taken`, `Enter a valid email address`, `This email is already registered`, `Password must be 8 to 10 characters`, `Add an uppercase letter`, `Passwords do not match`, `You must accept the terms`, `Please confirm you are human`; other wording (see `assets/validators.js`, `MESSAGES`): `Full name must be 2 to 50 characters`, `Full name cannot contain numbers`, `Username cannot contain spaces`, `Add a lowercase letter`, `Add a number`, `Add a special character (! @ # $ % ^ & *)`, `Password cannot contain spaces`.
Log in: `Incorrect username or password`. Checkout: `Name on card is required`, `Enter a valid card number`, `Card has expired`, `CVV must be 3 digits`, `Your card was declined`. Course: `Lesson not found`, `You have not bought this course`, `Course not found`.
