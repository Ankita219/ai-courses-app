(function () {
  'use strict';
  var V = Validators;
  if (App.redirectIfLoggedIn()) return;
  App.ready();
  App.reloadOnRestore();

  var form = document.getElementById('signup-form');
  var submit = document.getElementById('signup-submit');
  var names = ['fullname', 'username', 'email', 'password', 'confirm', 'terms', 'captcha'];
  var inputs = {};
  var errors = {};
  names.forEach(function (n) {
    inputs[n] = document.getElementById('signup-' + n);
    errors[n] = document.getElementById('signup-' + n + '-error');
  });
  var touched = {};
  var submitting = false;

  // Returns { msg, taken } for one field based on the current values.
  function check(n) {
    var v = inputs[n].value;
    var msg;
    switch (n) {
      case 'fullname': return { msg: V.validateFullName(v) };
      case 'username':
        msg = V.validateUsername(v);
        if (!msg && App.findUserByUsername(v)) return { msg: V.MESSAGES.usernameTaken, taken: true };
        return { msg: msg };
      case 'email':
        msg = V.validateEmail(v);
        if (!msg && App.findUserByEmail(v)) return { msg: V.MESSAGES.emailTaken, taken: true };
        return { msg: msg };
      case 'password': return { msg: V.validatePassword(v) };
      case 'confirm': return { msg: V.validateConfirm(inputs.password.value, v) };
      case 'terms': return { msg: V.validateTerms(inputs.terms.checked) };
      case 'captcha': return { msg: V.validateCaptcha(inputs.captcha.checked) };
    }
    return { msg: '' };
  }

  function show(n) {
    var r = check(n);
    // Messages show after the field was left (blur) and then update live.
    // "Already taken / registered" also shows while typing.
    var visible = touched[n] || r.taken;
    errors[n].textContent = visible ? r.msg : '';
    if (n !== 'terms' && n !== 'captcha') {
      if (visible && r.msg) inputs[n].setAttribute('aria-invalid', 'true');
      else inputs[n].removeAttribute('aria-invalid');
    }
    return r.msg;
  }

  function refresh() {
    var allValid = true;
    names.forEach(function (n) {
      if (check(n).msg) allValid = false;
    });
    submit.disabled = !allValid || submitting;
  }

  names.forEach(function (n) {
    var el = inputs[n];
    var isBox = n === 'terms' || n === 'captcha';
    el.addEventListener('blur', function () { touched[n] = true; show(n); refresh(); });
    el.addEventListener(isBox ? 'change' : 'input', function () {
      if (isBox) touched[n] = true;
      show(n);
      if (n === 'password' && touched.confirm) show('confirm');
      refresh();
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitting) return;
    var firstBad = null;
    names.forEach(function (n) {
      touched[n] = true;
      if (show(n) && !firstBad) firstBad = n;
    });
    refresh();
    if (firstBad) { inputs[firstBad].focus(); return; }
    submitting = true;
    submit.disabled = true;
    var res = App.createUser({
      fullName: inputs.fullname.value,
      username: inputs.username.value,
      email: inputs.email.value,
      password: inputs.password.value,
      confirm: inputs.confirm.value
    });
    if (!res.ok) {
      submitting = false;
      Object.keys(res.errors).forEach(function (k) {
        if (errors[k]) {
          errors[k].textContent = res.errors[k];
          inputs[k].setAttribute('aria-invalid', 'true');
        }
      });
      refresh();
      return;
    }
    App.startSession(res.user);
    App.redirect('../courses/');
  });

  refresh();
}());
