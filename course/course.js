(function () {
  'use strict';
  var V = Validators;
  var h = App.h;
  var user = App.requireUser();
  if (!user) return;
  App.reloadOnRestore();
  App.renderHeader(user, { link: { text: 'My courses', href: '../courses/', testid: 'header-courses' } });

  var page = document.getElementById('page');
  var course = App.getCourse(App.param('course') || '');

  function lessonUrl(n) { return '?course=' + course.id + '&lesson=' + n; }

  // 1. Unknown course
  if (!course) {
    page.appendChild(h('h1', { text: 'Course' }));
    page.appendChild(h('div', { class: 'message-box' }, [
      h('p', { 'data-testid': 'course-not-found', text: 'Course not found' }),
      h('a', { href: '../courses/', 'data-testid': 'course-not-found-link', text: 'Back to courses' })
    ]));
    App.ready();
    return;
  }

  // 2. Not bought (checked before "Lesson not found", A33)
  if (!App.hasPurchased(user.id, course.id)) {
    page.appendChild(h('h1', { 'data-testid': 'course-title', text: course.title }));
    page.appendChild(h('div', { class: 'message-box' }, [
      h('p', { 'data-testid': 'course-not-bought', text: 'You have not bought this course' }),
      h('a', { class: 'btn', href: '../checkout/?course=' + course.id, 'data-testid': 'course-buy-link', text: 'Buy this course' })
    ]));
    App.ready();
    return;
  }

  var completed = !!App.getCompletion(user.id, course.id);
  var rawLesson = App.param('lesson');

  // No lesson in the address: open the lesson Resume would open.
  if (rawLesson === null) {
    App.redirect(lessonUrl(App.resumeLesson(user.id, course.id)));
    return;
  }

  var lesson = V.parseLesson(rawLesson, App.TOTAL_LESSONS);

  // 3. Lesson that does not exist: no change to the saved last lesson
  if (lesson === null) {
    page.appendChild(h('h1', { 'data-testid': 'course-title', text: course.title }));
    page.appendChild(h('div', { class: 'message-box' }, [
      h('p', { 'data-testid': 'lesson-not-found', text: 'Lesson not found' }),
      h('a', {
        class: 'btn', 'data-testid': 'lesson-not-found-back', text: 'Back to course',
        href: '?course=' + course.id + '&lesson=' + App.resumeLesson(user.id, course.id)
      })
    ]));
    App.ready();
    return;
  }

  // 4. A real lesson. Opening it saves it for Resume (not in review mode of a completed course).
  if (!completed) App.setLastLesson(user.id, course.id, lesson);

  var total = App.TOTAL_LESSONS;
  var data = course.lessons[lesson - 1];
  var percent = V.progressPercent(lesson, total);

  document.title = course.title + ' - Lesson ' + lesson + ' - AI Courses';
  page.appendChild(h('h1', { 'data-testid': 'course-title', text: course.title }));
  page.appendChild(h('div', { class: 'status', 'data-testid': 'lesson-label', text: 'Lesson ' + lesson + ' of ' + total }));
  page.appendChild(h('div', {
    class: 'progress', role: 'progressbar', 'aria-label': 'Course progress', 'aria-valuemin': '0', 'aria-valuemax': '100',
    'aria-valuenow': String(percent), 'data-testid': 'lesson-progress'
  }, [h('span', { style: 'width:' + percent + '%' })]));

  page.appendChild(h('h2', { 'data-testid': 'lesson-title', text: 'Lesson ' + lesson + ': ' + data.title }));
  page.appendChild(h('div', { class: 'lesson-body', 'data-testid': 'lesson-body' }, [h('p', { text: data.text })]));

  var nav = h('div', { class: 'nav' });
  nav.appendChild(h('button', {
    type: 'button', class: 'btn btn-secondary', 'data-testid': 'lesson-prev', text: '← Previous', disabled: lesson === 1,
    onclick: function () {
      if (!App.requireUser(user.id)) return;
      App.go(lessonUrl(lesson - 1));
    }
  }));
  if (lesson < total) {
    nav.appendChild(h('button', {
      type: 'button', class: 'btn', 'data-testid': 'lesson-next', text: 'Next →',
      onclick: function () {
        if (!App.requireUser(user.id)) return;
        App.go(lessonUrl(lesson + 1));
      }
    }));
  } else {
    var finishing = false;
    nav.appendChild(h('button', {
      type: 'button', class: 'btn', 'data-testid': 'lesson-finish', text: 'Finish and exit',
      onclick: function () {
        if (finishing) return;
        if (!App.requireUser(user.id)) return;
        finishing = true;
        App.completeCourse(user.id, course.id);   // keeps the same date and id if already completed
        App.redirect('../courses/');
      }
    }));
  }
  page.appendChild(nav);

  page.appendChild(h('h2', { text: 'All lessons' }));
  var ol = h('ol', { class: 'lessons', 'data-testid': 'lesson-list' });
  course.lessons.forEach(function (l, i) {
    var cur = i + 1 === lesson;
    var li = h('li', { class: cur ? 'current' : null, 'aria-current': cur ? 'step' : null, 'data-testid': 'lesson-item-' + (i + 1) }, [l.title]);
    if (cur) li.appendChild(h('span', { class: 'here', text: ' ← you are here' }));
    ol.appendChild(li);
  });
  page.appendChild(ol);
  page.appendChild(h('p', { class: 'links' }, [
    h('a', { href: lessonUrl(1), 'data-testid': 'lesson-start-over', text: 'Start from beginning' })
  ]));

  App.ready();
}());
