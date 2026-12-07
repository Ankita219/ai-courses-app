(function () {
  'use strict';
  if (App.redirectIfLoggedIn()) return;
  App.ready();
  App.reloadOnRestore();

  var form = document.getElementById('login-form');
  var username = document.getElementById('login-username');
  var password = document.getElementById('login-password');
  var error = document.getElementById('login-error');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    error.textContent = '';
    username.removeAttribute('aria-invalid');
    password.removeAttribute('aria-invalid');
    // Username: case-insensitive, never trimmed. Password: case-sensitive.
    var user = App.login(username.value, password.value);
    if (!user) {
      error.textContent = Validators.MESSAGES.loginFailed;
      username.setAttribute('aria-invalid', 'true');
      password.setAttribute('aria-invalid', 'true');
      return;
    }
    App.redirect('../courses/');
  });
}());
