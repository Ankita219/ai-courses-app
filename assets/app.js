/*
 * Shared store / session / guards for the AI Courses practice portal.
 * All data lives in localStorage (no server). The store part also runs in Node
 * (tests provide a fake global localStorage); the DOM helpers are only used by pages.
 *
 * SECURITY NOTE: passwords are stored as plain text. This is a practice app only.
 */
(function (root, factory) {
  var V = (typeof module === 'object' && module.exports) ? require('./validators.js') : root.Validators;
  var api = factory(root, V);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.App = api;
}(typeof self !== 'undefined' ? self : this, function (root, V) {
  'use strict';

  var KEYS = {
    users: 'aic_users',
    session: 'aic_session',
    purchases: 'aic_purchases',
    progress: 'aic_progress',
    completions: 'aic_completions'
  };

  var COURSES = [
    {
      id: 'ai-basics', title: 'AI Basics', price: 19,
      description: 'What AI is and how it is used every day.',
      lessons: [
        { title: 'What is AI?', text: 'Artificial intelligence is software that learns patterns from data to make predictions or produce content. It is not a thinking person, but a very fast pattern matcher. In this lesson you will learn the key terms: model, data, training and output.' },
        { title: 'How AI models learn', text: 'Models learn by looking at many examples and adjusting themselves to reduce their mistakes. The quality and variety of the training data strongly shape what the model can do. You will see why more data is not always better data.' },
        { title: 'Everyday AI tools', text: 'AI already helps with search, translation, writing, photo editing and recommendations. Knowing which tool fits which task saves time and avoids frustration. We will look at simple examples you can try today.' },
        { title: 'AI limits and risks', text: 'AI can sound confident and still be wrong, and it can repeat biases found in its data. Never share private information with a tool you do not trust. Always check important answers before you rely on them.' }
      ]
    },
    {
      id: 'prompt-engineering', title: 'Prompt Engineering', price: 39,
      description: 'Write prompts that get reliable answers.',
      lessons: [
        { title: 'Anatomy of a good prompt', text: 'A strong prompt states the role, the task, the context and the format of the answer you want. Clear instructions leave less room for guessing. You will build a reusable prompt template in this lesson.' },
        { title: 'Giving examples and context', text: 'Showing one or two examples of the output you expect often works better than long explanations. Adding background facts helps the model stay on topic. You will practise turning vague requests into concrete ones.' },
        { title: 'Fixing bad outputs', text: 'When an answer is wrong, change one thing at a time: add detail, set limits, or ask the model to explain its steps. Keep the versions that work and note why they worked. This turns trial and error into a method.' },
        { title: 'Prompt patterns that work', text: 'Patterns such as step-by-step reasoning, asking for a critique, and fixed output formats are reliable in many situations. Pick a pattern that matches your goal instead of starting from nothing. You will collect your own small pattern library.' }
      ]
    },
    {
      id: 'ai-software-testing', title: 'AI for Software Testing', price: 59,
      description: 'Design, automate and review tests with AI.',
      lessons: [
        { title: 'AI in the QA process', text: 'AI can support testers in analysing requirements, finding risks and drafting test ideas. It assists the tester and does not replace their judgement. You will map where AI fits in each stage of a normal QA process.' },
        { title: 'Generating test cases with AI', text: 'Give the model a requirement and ask for positive, negative and boundary cases in a table. Then review the list and remove duplicates or wrong expectations. Good prompts produce cases you can run with little editing.' },
        { title: 'Automating tests with Playwright', text: 'Playwright drives a real browser and can check pages, forms and messages automatically. AI can draft a first version of a script from a test case. You will learn to use stable locators such as test ids.' },
        { title: 'Reviewing AI-written tests', text: 'Generated tests can contain wrong assertions, flaky waits or missing cases. Read every test, run it, and try to break it on purpose. A reviewed test is trustworthy; an unreviewed one is only a suggestion.' }
      ]
    }
  ];

  var TOTAL_LESSONS = 4;

  /* ---------- low-level storage ---------- */

  function ls() { return root.localStorage || globalThis.localStorage; }

  function read(key, fallback) {
    try {
      var raw = ls().getItem(key);
      if (raw == null) return fallback;
      var val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) { ls().setItem(key, JSON.stringify(value)); }

  function arr(key) { var v = read(key, []); return Array.isArray(v) ? v : []; }
  function obj(key) { var v = read(key, {}); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }

  function getCourse(id) {
    for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i];
    return null;
  }

  /* ---------- users ---------- */

  function getUsers() { return arr(KEYS.users); }

  function findUserByUsername(username) {
    var key = V.usernameKey(username);
    var users = getUsers();
    for (var i = 0; i < users.length; i++) if (V.usernameKey(users[i].username) === key) return users[i];
    return null;
  }

  function findUserByEmail(email) {
    var key = V.emailKey(email);
    var users = getUsers();
    for (var i = 0; i < users.length; i++) if (V.emailKey(users[i].email) === key) return users[i];
    return null;
  }

  function getUserById(id) {
    var users = getUsers();
    for (var i = 0; i < users.length; i++) if (users[i].id === id) return users[i];
    return null;
  }

  function newId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Validates everything again (as a server would) and stores nothing on failure.
  // Returns { ok:true, user } or { ok:false, errors:{ field: message } }.
  function createUser(input) {
    var fullName = String(input.fullName == null ? '' : input.fullName).trim();
    var email = String(input.email == null ? '' : input.email).trim();
    var username = String(input.username == null ? '' : input.username);
    var password = String(input.password == null ? '' : input.password);
    var errors = {};
    var m;
    if ((m = V.validateFullName(fullName))) errors.fullname = m;
    if ((m = V.validateUsername(username))) errors.username = m;
    else if (findUserByUsername(username)) errors.username = V.MESSAGES.usernameTaken;
    if ((m = V.validateEmail(email))) errors.email = m;
    else if (findUserByEmail(email)) errors.email = V.MESSAGES.emailTaken;
    if ((m = V.validatePassword(password))) errors.password = m;
    if ((m = V.validateConfirm(password, String(input.confirm == null ? password : input.confirm)))) errors.confirm = m;
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var user = { id: newId('u_'), fullName: fullName, username: username, email: email, password: password, createdAt: new Date().toISOString() };
    var users = getUsers();
    users.push(user);
    write(KEYS.users, users);
    return { ok: true, user: user };
  }

  /* ---------- session ---------- */

  // Session = { userId, loginAt, paid:[courseId,...], flash:boolean }
  function startSession(user) {
    var s = { userId: user.id, loginAt: new Date().toISOString(), paid: [], flash: false };
    write(KEYS.session, s);
    return s;
  }

  function getSession() {
    var s = read(KEYS.session, null);
    if (!s || typeof s !== 'object' || typeof s.userId !== 'string') return null;
    if (!Array.isArray(s.paid)) s.paid = [];
    return s;
  }

  function getCurrentUser() {
    var s = getSession();
    if (!s) return null;
    var u = getUserById(s.userId);
    if (!u) { ls().removeItem(KEYS.session); return null; }
    return u;
  }

  function login(username, password) {
    var u = findUserByUsername(String(username == null ? '' : username));
    if (!u || u.password !== String(password == null ? '' : password)) return null;
    startSession(u);
    return u;
  }

  function endSession() { ls().removeItem(KEYS.session); }

  /* ---------- purchases, progress, completions ---------- */

  function hasPurchased(userId, courseId) {
    var p = arr(KEYS.purchases);
    for (var i = 0; i < p.length; i++) if (p[i].userId === userId && p[i].courseId === courseId) return true;
    return false;
  }

  // Records a purchase once (never twice), puts it in the session list and arms the one-time message.
  // Returns false when there is no session or the course is unknown.
  function recordPayment(userId, courseId) {
    var s = getSession();
    if (!s || s.userId !== userId || !getCourse(courseId)) return false;
    if (!hasPurchased(userId, courseId)) {
      var p = arr(KEYS.purchases);
      p.push({ userId: userId, courseId: courseId, purchasedAt: new Date().toISOString() });
      write(KEYS.purchases, p);
    }
    if (s.paid.indexOf(courseId) === -1) s.paid.push(courseId);
    s.flash = true;
    write(KEYS.session, s);
    return true;
  }

  // Returns the list of course titles to show once (or null) and disarms the message.
  function consumePaymentMessage() {
    var s = getSession();
    if (!s || !s.flash) return null;
    s.flash = false;
    write(KEYS.session, s);
    var titles = [];
    for (var i = 0; i < s.paid.length; i++) {
      var c = getCourse(s.paid[i]);
      if (c) titles.push(c.title);
    }
    return titles.length ? titles : null;
  }

  function getLastLesson(userId, courseId) {
    var p = obj(KEYS.progress);
    var n = p[userId] && p[userId][courseId];
    return V.parseLesson(n == null ? null : String(n), TOTAL_LESSONS);
  }

  function setLastLesson(userId, courseId, lesson) {
    var n = V.parseLesson(String(lesson), TOTAL_LESSONS);
    if (n == null) return false;
    var p = obj(KEYS.progress);
    if (!p[userId] || typeof p[userId] !== 'object') p[userId] = {};
    p[userId][courseId] = n;
    write(KEYS.progress, p);
    return true;
  }

  function getCompletion(userId, courseId) {
    var c = arr(KEYS.completions);
    for (var i = 0; i < c.length; i++) if (c[i].userId === userId && c[i].courseId === courseId) return c[i];
    return null;
  }

  function allCertificateIds() {
    return arr(KEYS.completions).map(function (c) { return c.certId; });
  }

  // Marks the course completed once. Re-completing keeps the same date and id (A14).
  function completeCourse(userId, courseId, now, randomInt) {
    var existing = getCompletion(userId, courseId);
    if (existing) return existing;
    if (!hasPurchased(userId, courseId)) return null;
    var list = arr(KEYS.completions);
    var d = now || new Date();
    var rec = {
      userId: userId,
      courseId: courseId,
      date: V.formatCertDate(d),
      certId: V.generateCertId(list.map(function (c) { return c.certId; }), randomInt),
      completedAt: d.toISOString()
    };
    list.push(rec);
    write(KEYS.completions, list);
    return rec;
  }

  // state: 'not-bought' | 'not-started' | 'in-progress' | 'completed'
  function courseState(userId, courseId) {
    if (!hasPurchased(userId, courseId)) return { state: 'not-bought', lesson: null, percent: 0, completion: null };
    var comp = getCompletion(userId, courseId);
    if (comp) return { state: 'completed', lesson: TOTAL_LESSONS, percent: 100, completion: comp };
    var last = getLastLesson(userId, courseId);
    if (!last) return { state: 'not-started', lesson: null, percent: 0, completion: null };
    return { state: 'in-progress', lesson: last, percent: V.progressPercent(last, TOTAL_LESSONS), completion: null };
  }

  // The lesson the Resume button opens (lesson 1 if none opened or course completed).
  function resumeLesson(userId, courseId) {
    if (getCompletion(userId, courseId)) return 1;
    return getLastLesson(userId, courseId) || 1;
  }

  /* ---------- DOM helpers (browser only) ---------- */

  function h(tag, attrs, kids) {
    var el = root.document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v == null) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    });
    (kids || []).forEach(function (kid) {
      if (kid == null || kid === false) return;
      el.appendChild(typeof kid === 'string' ? root.document.createTextNode(kid) : kid);
    });
    return el;
  }

  function param(name) { return new URLSearchParams(root.location.search).get(name); }

  function go(url) { root.location.assign(url); }
  function redirect(url) { root.location.replace(url); }

  function ready() {
    if (root.document && root.document.body) root.document.body.classList.remove('pending');
  }

  // Logged-in pages call this on load and before every action. Returns the user or null (after redirecting).
  function requireUser(expectedId) {
    var u = getCurrentUser();
    if (!u) { redirect('../login/'); return null; }
    if (expectedId && u.id !== expectedId) { root.location.reload(); return null; }
    return u;
  }

  // Sign up / Log in: a logged-in user goes straight to Courses. Returns true when redirecting.
  function redirectIfLoggedIn() {
    if (getCurrentUser()) { redirect('../courses/'); return true; }
    return false;
  }

  function logout() {
    endSession();
    redirect('../login/');
  }

  // opts: { link: { text, href, testid } }
  function renderHeader(user, opts) {
    var host = root.document.getElementById('site-header');
    if (!host) return;
    host.textContent = '';
    host.appendChild(h('span', { class: 'brand' }, [h('span', { class: 'brand-mark', 'aria-hidden': 'true', text: 'AI' }), 'LOGO']));
    var right = h('div', { class: 'header-right' });
    right.appendChild(h('span', { class: 'greeting', 'data-testid': 'header-greeting', text: 'Hello, ' + user.fullName }));
    if (opts && opts.link) {
      right.appendChild(h('a', { class: 'btn btn-small btn-secondary', href: opts.link.href, 'data-testid': opts.link.testid, text: opts.link.text }));
    }
    right.appendChild(h('button', {
      type: 'button', class: 'btn btn-small btn-secondary', 'data-testid': 'logout', text: 'Log out',
      onclick: function () { logout(); }
    }));
    host.appendChild(right);
  }

  // Back/forward cache: re-run the page so the session is checked again.
  function reloadOnRestore() {
    if (!root.addEventListener) return;
    root.addEventListener('pageshow', function (e) { if (e.persisted) root.location.reload(); });
  }

  return {
    KEYS: KEYS, COURSES: COURSES, TOTAL_LESSONS: TOTAL_LESSONS, V: V,
    getCourse: getCourse,
    getUsers: getUsers, findUserByUsername: findUserByUsername, findUserByEmail: findUserByEmail, createUser: createUser,
    startSession: startSession, getSession: getSession, getCurrentUser: getCurrentUser, login: login, endSession: endSession,
    hasPurchased: hasPurchased, recordPayment: recordPayment, consumePaymentMessage: consumePaymentMessage,
    getLastLesson: getLastLesson, setLastLesson: setLastLesson,
    getCompletion: getCompletion, allCertificateIds: allCertificateIds, completeCourse: completeCourse,
    courseState: courseState, resumeLesson: resumeLesson,
    h: h, param: param, go: go, redirect: redirect, ready: ready,
    requireUser: requireUser, redirectIfLoggedIn: redirectIfLoggedIn, logout: logout, renderHeader: renderHeader,
    reloadOnRestore: reloadOnRestore
  };
}));
