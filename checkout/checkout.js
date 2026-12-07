(function () {
  'use strict';
  var V = Validators;
  var h = App.h;
  var user = App.requireUser();
  if (!user) return;
  App.reloadOnRestore();
  App.renderHeader(user, { link: { text: 'Back to courses', href: '../courses/', testid: 'header-courses' } });

  var page = document.getElementById('page');
  var course = App.getCourse(App.param('course') || '');

  if (!course) {
    page.appendChild(h('h1', { text: 'Checkout' }));
    page.appendChild(h('div', { class: 'message-box' }, [
      h('p', { 'data-testid': 'checkout-not-found', text: 'Course not found' }),
      h('a', { href: '../courses/', 'data-testid': 'checkout-not-found-link', text: 'Back to courses' })
    ]));
    App.ready();
    return;
  }

  // Already owned: never charge twice, go to Courses without any message.
  if (App.hasPurchased(user.id, course.id)) {
    App.redirect('../courses/');
    return;
  }

  var priceText = '$' + course.price;
  page.appendChild(h('h1', { 'data-testid': 'checkout-title', text: 'Checkout' }));
  var form = h('form', { class: 'panel', 'data-testid': 'checkout-form', novalidate: true });
  form.appendChild(h('div', { class: 'summary', 'data-testid': 'checkout-summary', text: 'Order: ' + course.title + ' — ' + priceText }));

  function field(id, label, extra) {
    var input = h('input', Object.assign({ type: 'text', id: 'checkout-' + id, name: id, 'data-testid': 'checkout-' + id, 'aria-describedby': 'checkout-' + id + '-error' }, extra || {}));
    var err = h('p', { class: 'error', id: 'checkout-' + id + '-error', 'data-testid': 'checkout-' + id + '-error', 'aria-live': 'polite' });
    var wrap = h('div', { class: 'field' }, [h('label', { for: 'checkout-' + id, text: label }), input, err]);
    return { wrap: wrap, input: input, err: err };
  }

  var fName = field('name', 'Name on card', { autocomplete: 'cc-name' });
  var fCard = field('card-number', 'Card number', { autocomplete: 'cc-number', inputmode: 'numeric' });
  var fExp = field('expiry', 'Expiry (MM/YY)', { autocomplete: 'cc-exp', placeholder: 'MM/YY' });
  var fCvv = field('cvv', 'CVV', { autocomplete: 'cc-csc', inputmode: 'numeric' });

  form.appendChild(fName.wrap);
  form.appendChild(fCard.wrap);
  form.appendChild(h('div', { class: 'row' }, [fExp.wrap, fCvv.wrap]));

  var processing = h('p', { class: 'processing', 'data-testid': 'checkout-processing', text: 'Processing payment...', hidden: true });
  var errorBox = h('p', { class: 'error-box', 'data-testid': 'checkout-error' });
  form.appendChild(h('div', { role: 'status', 'data-testid': 'checkout-message' }, [processing, errorBox]));

  var pay = h('button', { type: 'submit', class: 'btn btn-block', 'data-testid': 'checkout-pay', id: 'checkout-pay', text: 'Pay ' + priceText });
  form.appendChild(pay);
  page.appendChild(form);

  var fields = [
    { f: fName, check: function () { return V.validateCardName(fName.input.value); } },
    { f: fCard, check: function () { return V.validateCardNumber(fCard.input.value); } },
    { f: fExp, check: function () { return V.validateExpiry(fExp.input.value, new Date()); } },
    { f: fCvv, check: function () { return V.validateCvv(fCvv.input.value); } }
  ];
  var attempted = false;
  var busy = false;

  function showField(item) {
    var msg = item.check();
    item.f.err.textContent = msg;
    if (msg) item.f.input.setAttribute('aria-invalid', 'true'); else item.f.input.removeAttribute('aria-invalid');
    return msg;
  }

  fields.forEach(function (item) {
    item.f.input.addEventListener('input', function () {
      if (attempted) showField(item);
      else item.f.input.removeAttribute('aria-invalid');
    });
  });

  function fail(msg, cardField) {
    processing.hidden = true;
    if (cardField) {
      fCard.err.textContent = msg;
      fCard.input.setAttribute('aria-invalid', 'true');
    } else {
      errorBox.textContent = msg;
    }
    busy = false;
    pay.disabled = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;                       // a second click/Enter while processing is ignored
    if (!App.requireUser(user.id)) return;  // session ended in another tab
    errorBox.textContent = '';
    attempted = true;
    var firstBad = null;
    fields.forEach(function (item) {
      if (showField(item) && !firstBad) firstBad = item;
    });
    if (firstBad) { firstBad.f.input.focus(); return; }   // errors stop the click; Pay stays enabled

    busy = true;
    pay.disabled = true;
    processing.hidden = false;
    var kind = V.classifyCard(fCard.input.value);

    setTimeout(function () {
      if (!App.requireUser(user.id)) return;
      if (App.hasPurchased(user.id, course.id)) { App.redirect('../courses/'); return; }
      if (kind === 'success') {
        if (!App.recordPayment(user.id, course.id)) { App.redirect('../login/'); return; }
        App.redirect('../courses/');
      } else if (kind === 'declined') {
        fail(V.MESSAGES.cardDeclined, false);
      } else {
        fail(V.MESSAGES.cardNumberInvalid, true);
      }
    }, 1000);
  });

  App.ready();
}());
