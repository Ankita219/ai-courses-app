(function () {
  'use strict';
  var h = App.h;
  var user = App.requireUser();
  if (!user) return;
  App.reloadOnRestore();
  App.renderHeader(user, { link: { text: 'Back to courses', href: '../courses/', testid: 'header-courses' } });

  var page = document.getElementById('page');
  var course = App.getCourse(App.param('course') || '');
  var rec = course ? App.getCompletion(user.id, course.id) : null;

  // Only the user who completed the course sees a certificate. Nothing else is ever rendered.
  if (!course || !rec) {
    page.appendChild(h('div', { class: 'message-box' }, [
      h('h1', { text: 'Access denied' }),
      h('p', { 'data-testid': 'certificate-denied', text: 'Access denied. You can only view a certificate for a course you have completed.' }),
      h('a', { class: 'btn', href: '../courses/', 'data-testid': 'certificate-denied-link', text: 'Back to courses' })
    ]));
    App.ready();
    return;
  }

  page.appendChild(h('div', { class: 'certificate', 'data-testid': 'certificate' }, [
    h('div', { class: 'cert-heading', 'data-testid': 'certificate-heading', text: 'CERTIFICATE OF COMPLETION' }),
    h('p', { text: 'This certifies that' }),
    h('div', { class: 'cert-name', 'data-testid': 'certificate-name', text: user.fullName }),
    h('p', { text: 'has successfully completed the course' }),
    h('div', { class: 'cert-course', 'data-testid': 'certificate-course', text: course.title }),
    h('div', { class: 'cert-meta' }, [
      h('span', { 'data-testid': 'certificate-date', text: 'Completed on: ' + rec.date }),
      h('span', { 'data-testid': 'certificate-id', text: 'Certificate ID: ' + rec.certId })
    ])
  ]));

  page.appendChild(h('div', { class: 'cert-actions' }, [
    h('button', {
      type: 'button', class: 'btn', 'data-testid': 'certificate-download', text: 'Download PDF',
      onclick: function () {
        if (!App.requireUser(user.id)) return;
        Pdf.download({ name: user.fullName, course: course.title, date: rec.date, id: rec.certId });
      }
    }),
    h('a', { class: 'btn btn-secondary', href: '../courses/', 'data-testid': 'certificate-back', text: 'Back to courses' })
  ]));

  App.ready();
}());
