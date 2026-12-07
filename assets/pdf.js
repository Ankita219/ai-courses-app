/*
 * Tiny hand-made PDF writer (no library): one A4 landscape page with the certificate text.
 * UMD: window.Pdf in the browser, require() in Node (used by tests/pdf.test.js).
 * Text uses the standard Helvetica fonts with WinAnsi encoding. Characters outside
 * Latin-1 (for example Cyrillic or emoji) cannot be drawn with these fonts and become "?".
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Pdf = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Helvetica advance widths for ASCII 32..126 (units per 1000 em).
  var W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
    556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
    667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
    278,278,278,469,556,333,
    556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,
    334,260,334,584];
  var W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
    556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,
    722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
    333,278,333,584,556,333,
    556,556,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,
    389,280,389,584];

  // Map text to Latin-1 safe characters.
  function clean(text) {
    var out = '';
    Array.from(String(text)).forEach(function (ch) {
      var c = ch.charCodeAt(0);
      if (ch.length > 1 || c > 255 || (c >= 127 && c <= 159) || c < 32) out += (c < 32 ? ' ' : '?');
      else out += ch;
    });
    return out;
  }

  function width(text, bold, size) {
    var table = bold ? W_BOLD : W_REG;
    var total = 0;
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      total += (c >= 32 && c <= 126) ? table[c - 32] : 556;
    }
    return total * size / 1000;
  }

  function esc(text) { return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  function num(n) { return (Math.round(n * 100) / 100).toString(); }

  // align: 'center' (x = center), 'left' (x = left), 'right' (x = right edge)
  function textOp(raw, bold, size, x, y, align, maxWidth) {
    var t = clean(raw);
    var s = size;
    if (maxWidth) while (s > 8 && width(t, bold, s) > maxWidth) s -= 1;
    var w = width(t, bold, s);
    var px = align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x);
    return 'BT /' + (bold ? 'F2' : 'F1') + ' ' + num(s) + ' Tf ' + num(px) + ' ' + num(y) + ' Td (' + esc(t) + ') Tj ET\n';
  }

  // data: { name, course, date, id } -> Uint8Array (valid one-page PDF)
  function buildCertificate(data) {
    var pw = 842, ph = 595, cx = pw / 2;
    var c = '';
    c += '0.12 0.23 0.54 RG 3 w 30 30 782 535 re S\n';
    c += '1 w 40 40 762 515 re S\n';
    c += '0.12 0.23 0.54 rg\n';
    c += textOp('CERTIFICATE OF COMPLETION', true, 28, cx, 470, 'center', 700);
    c += '0 g\n';
    c += textOp('This certifies that', false, 16, cx, 410, 'center');
    c += textOp(data.name, true, 34, cx, 355, 'center', 680);
    c += textOp('has successfully completed the course', false, 16, cx, 300, 'center');
    c += '0.12 0.23 0.54 rg\n';
    c += textOp(data.course, true, 26, cx, 250, 'center', 680);
    c += '0 g\n';
    c += textOp('Completed on: ' + data.date, false, 13, 80, 100, 'left');
    c += textOp('Certificate ID: ' + data.id, false, 13, pw - 80, 100, 'right');

    var objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      '<< /Length ' + c.length + ' >>\nstream\n' + c + 'endstream'
    ];

    var out = '%PDF-1.4\n%âãÏÓ\n';
    var offsets = [];
    objs.forEach(function (body, i) {
      offsets.push(out.length);
      out += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
    });
    var xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    offsets.forEach(function (o) {
      var s = String(o);
      while (s.length < 10) s = '0' + s;
      out += s + ' 00000 n \n';
    });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';

    var bytes = new Uint8Array(out.length);
    for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return bytes;
  }

  function fileName(id) { return 'Certificate-' + id + '.pdf'; }

  // Browser only: starts a download of the PDF.
  function download(data) {
    var blob = new Blob([buildCertificate(data)], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName(data.id);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  return { buildCertificate: buildCertificate, fileName: fileName, download: download, clean: clean };
}));
