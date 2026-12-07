(function () {
  'use strict';
  var V = Validators;
  var h = App.h;
  var user = App.requireUser();
  if (!user) return;
  App.reloadOnRestore();
  App.renderHeader(user, null);

  // One-time payment message: only on the Courses load that directly follows a payment.
  var titles = App.consumePaymentMessage();
  if (titles) {
    var banner = h('div', { class: 'banner', role: 'status', 'data-testid': 'courses-banner' }, [
      h('div', null, [
        h('span', { class: 'tick', 'aria-hidden': 'true', text: '✓' }),
        h('span', { 'data-testid': 'courses-banner-text', text: V.paymentMessage(titles) })
      ]),
      h('button', {
        type: 'button', class: 'banner-close', 'aria-label': 'Close message', title: 'Close message',
        'data-testid': 'courses-banner-close', text: '×',
        onclick: function () {
          if (!App.requireUser(user.id)) return;
          banner.remove();
        }
      })
    ]);
    document.getElementById('banner-slot').appendChild(banner);
  }

  var list = document.getElementById('courses-list');
  App.COURSES.forEach(function (c) {
    var st = App.courseState(user.id, c.id);
    var tid = 'course-card-' + c.id;
    var body = h('div', { class: 'card-body' });
    body.appendChild(h('h2', { 'data-testid': tid + '-title', text: c.title }));
    body.appendChild(h('p', { 'data-testid': tid + '-description', text: c.description }));

    var actions = h('div', { class: 'card-actions' });

    if (st.state === 'not-bought') {
      body.appendChild(h('div', { class: 'status', 'data-testid': tid + '-status' }, [
        h('span', { class: 'price', 'data-testid': tid + '-price', text: '$' + c.price })
      ]));
      actions.appendChild(h('a', { class: 'btn btn-small', href: '../checkout/?course=' + c.id, 'data-testid': tid + '-button', text: 'Buy' }));
    } else {
      var bar = h('div', {
        class: 'progress', role: 'progressbar', 'aria-label': c.title + ' progress',
        'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(st.percent), 'data-testid': tid + '-progress'
      }, [h('span', { style: 'width:' + st.percent + '%' })]);
      body.appendChild(bar);
      if (st.state === 'not-started') {
        body.appendChild(h('div', { class: 'status', 'data-testid': tid + '-status', text: 'Not started · 4 lessons' }));
        actions.appendChild(h('a', { class: 'btn btn-small', href: '../course/?course=' + c.id + '&lesson=1', 'data-testid': tid + '-button', text: 'Start course' }));
      } else if (st.state === 'in-progress') {
        body.appendChild(h('div', { class: 'status', 'data-testid': tid + '-status', text: 'Lesson ' + st.lesson + ' of 4' }));
        actions.appendChild(h('a', { class: 'btn btn-small', href: '../course/?course=' + c.id + '&lesson=' + st.lesson, 'data-testid': tid + '-button', text: 'Resume' }));
      } else {
        body.appendChild(h('div', { class: 'status badge-done', 'data-testid': tid + '-status', text: '✓ Completed' }));
        actions.appendChild(h('a', { class: 'btn btn-small', href: '../certificate/?course=' + c.id, 'data-testid': tid + '-button', text: 'View certificate' }));
        actions.appendChild(h('p', { class: 'links' }, [
          h('a', { href: '../course/?course=' + c.id + '&lesson=1', 'data-testid': tid + '-review', text: 'Review course' })
        ]));
      }
    }
    body.appendChild(actions);

    list.appendChild(h('div', { class: 'card', 'data-testid': tid, 'data-course': c.id, 'data-state': st.state }, [
      h('div', { class: 'card-img', 'aria-hidden': 'true' }),
      body
    ]));
  });

  App.ready();
}());
