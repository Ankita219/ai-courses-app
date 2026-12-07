/*
 * Pure validation functions for the AI Courses practice portal.
 * UMD style: works in the browser (window.Validators) and in Node (require).
 * Every validate* function returns '' when the value is valid, otherwise the message text.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Validators = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MESSAGES = {
    fullNameRequired: 'Full name is required',
    fullNameLength: 'Full name must be 2 to 50 characters',
    fullNameDigits: 'Full name cannot contain numbers',
    fullNameChars: "Full name can only contain letters, spaces and - ' .",
    usernameLength: 'Username must be 8 to 10 characters',
    usernameSpaces: 'Username cannot contain spaces',
    usernameChars: 'Username can only contain letters, numbers and ! @ # $ % ^ & * _ .',
    usernameTaken: 'This username is already taken',
    emailInvalid: 'Enter a valid email address',
    emailTaken: 'This email is already registered',
    passwordLength: 'Password must be 8 to 10 characters',
    passwordSpaces: 'Password cannot contain spaces',
    passwordChars: 'Password can only contain English letters, numbers and symbols',
    passwordUpper: 'Add an uppercase letter',
    passwordLower: 'Add a lowercase letter',
    passwordNumber: 'Add a number',
    passwordSpecial: 'Add a special character (! @ # $ % ^ & *)',
    confirmMismatch: 'Passwords do not match',
    terms: 'You must accept the terms',
    captcha: 'Please confirm you are human',
    loginFailed: 'Incorrect username or password',
    cardNameRequired: 'Name on card is required',
    cardNumberRequired: 'Card number is required',
    cardNumberInvalid: 'Enter a valid card number',
    expiryRequired: 'Expiry is required',
    expiryFormat: 'Enter expiry as MM/YY',
    expiryExpired: 'Card has expired',
    cvvRequired: 'CVV is required',
    cvvInvalid: 'CVV must be 3 digits',
    cardDeclined: 'Your card was declined'
  };

  var SUCCESS_CARD = '4242424242424242';
  var DECLINED_CARD = '4000000000000002';

  function len(s) { return Array.from(s).length; }

  function validateFullName(raw) {
    var v = String(raw == null ? '' : raw).trim();
    if (v === '') return MESSAGES.fullNameRequired;
    var n = len(v);
    if (n < 2 || n > 50) return MESSAGES.fullNameLength;
    if (/\p{N}/u.test(v)) return MESSAGES.fullNameDigits;
    if (!/^[\p{L}\p{M} '.\-]+$/u.test(v)) return MESSAGES.fullNameChars;
    return '';
  }

  // Username is never trimmed: a leading/trailing space is an error.
  function validateUsername(raw) {
    var v = String(raw == null ? '' : raw);
    var n = len(v);
    if (n < 8 || n > 10) return MESSAGES.usernameLength;
    if (/\s/.test(v)) return MESSAGES.usernameSpaces;
    if (!/^[A-Za-z0-9!@#$%^&*_.]+$/.test(v)) return MESSAGES.usernameChars;
    return '';
  }

  var EMAIL_LOCAL = /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~\-]+(\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~\-]+)*$/;
  var EMAIL_LABEL = /^[A-Za-z0-9]([A-Za-z0-9\-]*[A-Za-z0-9])?$/;

  function validateEmail(raw) {
    var v = String(raw == null ? '' : raw).trim();
    if (v === '' || v.length > 254) return MESSAGES.emailInvalid;
    var at = v.lastIndexOf('@');
    if (at < 1 || at !== v.indexOf('@')) return MESSAGES.emailInvalid;
    var local = v.slice(0, at);
    var domain = v.slice(at + 1);
    if (local.length > 64 || !EMAIL_LOCAL.test(local)) return MESSAGES.emailInvalid;
    var labels = domain.split('.');
    if (labels.length < 2) return MESSAGES.emailInvalid;
    for (var i = 0; i < labels.length; i++) {
      if (labels[i].length === 0 || labels[i].length > 63 || !EMAIL_LABEL.test(labels[i])) return MESSAGES.emailInvalid;
    }
    if (!/^[A-Za-z]{2,}$/.test(labels[labels.length - 1])) return MESSAGES.emailInvalid;
    return '';
  }

  // Password is never trimmed.
  function validatePassword(raw) {
    var v = String(raw == null ? '' : raw);
    var n = len(v);
    if (n < 8 || n > 10) return MESSAGES.passwordLength;
    if (/\s/.test(v)) return MESSAGES.passwordSpaces;
    if (!/^[\x21-\x7E]+$/.test(v)) return MESSAGES.passwordChars;
    if (!/[A-Z]/.test(v)) return MESSAGES.passwordUpper;
    if (!/[a-z]/.test(v)) return MESSAGES.passwordLower;
    if (!/[0-9]/.test(v)) return MESSAGES.passwordNumber;
    if (!/[!@#$%^&*]/.test(v)) return MESSAGES.passwordSpecial;
    return '';
  }

  function validateConfirm(password, confirm) {
    return String(password == null ? '' : password) === String(confirm == null ? '' : confirm) &&
      String(confirm == null ? '' : confirm) !== '' ? '' : MESSAGES.confirmMismatch;
  }

  function validateTerms(checked) { return checked ? '' : MESSAGES.terms; }
  function validateCaptcha(checked) { return checked ? '' : MESSAGES.captcha; }

  function usernameKey(u) { return String(u == null ? '' : u).toLowerCase(); }
  function emailKey(e) { return String(e == null ? '' : e).trim().toLowerCase(); }

  /* ---------- checkout ---------- */

  function validateCardName(raw) {
    return String(raw == null ? '' : raw).trim() === '' ? MESSAGES.cardNameRequired : '';
  }

  function cardDigits(raw) { return String(raw == null ? '' : raw).replace(/ /g, ''); }

  // Format check only: 16 digits, spaces allowed anywhere.
  function validateCardNumber(raw) {
    var s = String(raw == null ? '' : raw);
    var d = cardDigits(s);
    if (d === '') return MESSAGES.cardNumberRequired;
    if (!/^[0-9]+$/.test(d) || d.length !== 16) return MESSAGES.cardNumberInvalid;
    return '';
  }

  // 'success' | 'declined' | 'invalid' (call only after validateCardNumber returned '')
  function classifyCard(raw) {
    var d = cardDigits(raw);
    if (d === SUCCESS_CARD) return 'success';
    if (d === DECLINED_CARD) return 'declined';
    return 'invalid';
  }

  // now: Date (injectable for tests). Current month is still valid.
  function validateExpiry(raw, now) {
    var v = String(raw == null ? '' : raw).trim();
    if (v === '') return MESSAGES.expiryRequired;
    var m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(v);
    if (!m) return MESSAGES.expiryFormat;
    var d = now || new Date();
    var cur = d.getFullYear() * 12 + d.getMonth();
    var exp = (2000 + parseInt(m[2], 10)) * 12 + (parseInt(m[1], 10) - 1);
    return exp < cur ? MESSAGES.expiryExpired : '';
  }

  function validateCvv(raw) {
    var v = String(raw == null ? '' : raw);
    if (v === '') return MESSAGES.cvvRequired;
    return /^[0-9]{3}$/.test(v) ? '' : MESSAGES.cvvInvalid;
  }

  /* ---------- courses / certificates ---------- */

  // Returns an integer 1..total, or null for anything else (0, 5, -1, 1.5, abc, '', null).
  function parseLesson(raw, total) {
    if (raw == null) return null;
    var max = total || 4;
    if (!/^[0-9]+$/.test(String(raw))) return null;
    if (String(raw).length > 1 && String(raw)[0] === '0') return null;
    var n = parseInt(raw, 10);
    return n >= 1 && n <= max ? n : null;
  }

  function progressPercent(lesson, total) {
    return Math.round((lesson / (total || 4)) * 100);
  }

  function joinTitles(titles) {
    if (titles.length <= 1) return titles.join('');
    return titles.slice(0, -1).join(', ') + ' and ' + titles[titles.length - 1];
  }

  function paymentMessage(titles) {
    if (!titles || titles.length === 0) return '';
    return 'Payment successful. ' + joinTitles(titles) + (titles.length === 1 ? ' is' : ' are') + ' now in your courses.';
  }

  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }

  // Local (device) date as dd/mm/yyyy.
  function formatCertDate(d) {
    return pad(d.getDate(), 2) + '/' + pad(d.getMonth() + 1, 2) + '/' + pad(d.getFullYear(), 4);
  }

  // existing: array or Set of ids already used; randomInt: function returning an integer 0..99999999
  function generateCertId(existing, randomInt) {
    var used = existing instanceof Set ? existing : new Set(existing || []);
    var rnd = randomInt || defaultRandomInt;
    for (var i = 0; i < 1000; i++) {
      var id = pad(rnd(), 8);
      if (!used.has(id)) return id;
    }
    for (var n = 0; n < 100000000; n++) {
      var seq = pad(n, 8);
      if (!used.has(seq)) return seq;
    }
    throw new Error('No certificate id available');
  }

  function defaultRandomInt() {
    var c = (typeof self !== 'undefined' && self.crypto) || (typeof globalThis !== 'undefined' && globalThis.crypto);
    if (c && c.getRandomValues) {
      var a = new Uint32Array(1);
      c.getRandomValues(a);
      return a[0] % 100000000;
    }
    return Math.floor(Math.random() * 100000000);
  }

  return {
    MESSAGES: MESSAGES,
    SUCCESS_CARD: SUCCESS_CARD,
    DECLINED_CARD: DECLINED_CARD,
    validateFullName: validateFullName,
    validateUsername: validateUsername,
    validateEmail: validateEmail,
    validatePassword: validatePassword,
    validateConfirm: validateConfirm,
    validateTerms: validateTerms,
    validateCaptcha: validateCaptcha,
    usernameKey: usernameKey,
    emailKey: emailKey,
    validateCardName: validateCardName,
    validateCardNumber: validateCardNumber,
    classifyCard: classifyCard,
    validateExpiry: validateExpiry,
    validateCvv: validateCvv,
    parseLesson: parseLesson,
    progressPercent: progressPercent,
    joinTitles: joinTitles,
    paymentMessage: paymentMessage,
    formatCertDate: formatCertDate,
    generateCertId: generateCertId
  };
}));
