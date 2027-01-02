(function () {
  'use strict';
  var target;
  var selection;
  var composing = false;
  var general = [['(', '('], [')', ')'], ['^', '^'], ['x', 'x'], ['y', 'y'], ['√', 'sqrt()'], ['π', 'pi'], ['×', '*'], ['÷', '/'], ['−', '-'], ['+', '+'], [',', ',']];
  var latex = [['a/b', '\\frac{}{}'], ['√', '\\sqrt{}'], ['^', '^{}'], ['_', '_{}'], ['π', '\\pi'], ['∫', '\\int'], ['Σ', '\\sum'], ['∞', '\\infty'], ['α', '\\alpha'], ['{', '{'], ['}', '}'], ['\\', '\\']];
  function editable(el) {
    return el && !el.disabled && !el.readOnly && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' && /^(text|tel)?$/.test(el.type) && el.id !== 'tool-search');
  }
  function remember() {
    if (!editable(target)) return;
    try { selection = { start: target.selectionStart, end: target.selectionEnd }; } catch (_) {}
  }
  function keys() {
    var site = document.documentElement.dataset.cybSite;
    var inStudio = target?.getRootNode()?.host?.id === 'v-studio';
    var numeric = target && (/matrix|fitInput/i.test(target.id) ||
      inStudio && (target.id === 'param' || ['math-linear','math-geometry'].includes(site)));
    var list = site === 'math-latex' ? latex : numeric ? [['−', '-'], ['.', '.'], ['e', 'e'], ['␣', ' '], ['↵', '\n']] : general;
    if (numeric) list = [['/', '/'], [';', ';']].concat(list);
    if (site === 'math-complex' && !numeric) list = [['z', 'z'], ['i', 'i']].concat(general.slice(0, 3), general.slice(5));
    if (!numeric && site !== 'math-latex') {
      if (site === 'math-sequence') list = [['n','n']].concat(list);
      if (['math-3d','math-fourier','math-plotter','math-complex'].includes(site)) list = [['t','t']].concat(list);
      list = list.concat([['=','='],[';',';'],['a','a'],['²','^2'],['sin','sin()'],['cos','cos()'],['ln','log()'],['|x|','abs()']]);
    }
    return list.map(function (item) { return { label: item[0], value: item[1] }; }).concat([{ label: '←', value: 'left' }, { label: '→', value: 'right' }, { label: '⌫', value: 'backspace' }]);
  }
  function publish() {
    var info = { active: !!(editable(target) && target.getRootNode().activeElement === target), keys: keys(), language: document.documentElement.lang || 'zh-Hans' };
    window.dispatchEvent(new CustomEvent('cyb-editor-state', { detail: info }));
  }
  function insert(value) {
    if (!editable(target) || composing || typeof value !== 'string' || value.length > 100) return false;
    target.focus({ preventScroll: true });
    var start = Number.isInteger(selection?.start) ? selection.start : target.value.length;
    var end = Number.isInteger(selection?.end) ? selection.end : start;
    start = Math.max(0, Math.min(start, target.value.length)); end = Math.max(start, Math.min(end, target.value.length));
    if (value === 'left' || value === 'right') {
      var caret = value === 'left' ? Math.max(0, start - 1) : Math.min(target.value.length, end + 1);
      try { target.setSelectionRange(caret, caret); } catch (_) {}
    } else {
      if (value === 'backspace') {
        if (start === end && start > 0) start -= /[\uDC00-\uDFFF]/.test(target.value[start - 1]) ? 2 : 1;
        value = '';
      }
      var selected = target.value.slice(start, end);
      var wrapped = selected && (value.includes('{}') || value.endsWith('()'));
      if (wrapped) value = value.replace('{}', () => '{' + selected + '}').replace('()', () => '(' + selected + ')');
      // Text editing commands preserve browser undo when supported; fallback works on numeric fields.
      var inserted = false;
      try { target.setSelectionRange(start, end); inserted = document.execCommand('insertText', false, value); } catch (_) {}
      if (!inserted) {
        target.value = target.value.slice(0, start) + value + target.value.slice(end);
        try { target.setSelectionRange(start + value.length, start + value.length); } catch (_) {}
        target.dispatchEvent(new Event('input', { bubbles: true }));
      }
      var offset = value.includes('{}') ? value.indexOf('{}') + 1 : !wrapped && value.endsWith('()') ? value.length - 1 : value.length;
      if (offset !== value.length) try { target.setSelectionRange(start + offset, start + offset); } catch (_) {}
    }
    remember(); publish(); return true;
  }
  window.CYBEditor = { insert: insert, keys: keys, active: function () { return editable(target); } };
  document.addEventListener('focusin', function (event) {
    var el = event.composedPath()[0];
    target = editable(el) ? el : undefined;
    remember(); publish();
  });
  window.CYBEditor.blur = function () { target?.blur(); target = undefined; publish(); };
  window.CYBEditor.eraseSelectionOrLine = function () {
    if (!editable(target) || composing) return;
    remember();
    if (selection.start === selection.end) selection.start = target.value.lastIndexOf('\n', selection.end - 1) + 1;
    insert('backspace');
  };
  document.addEventListener('select', remember, true);
  document.addEventListener('keyup', remember, true);
  document.addEventListener('pointerup', remember, true);
  document.addEventListener('focusout', function () { setTimeout(publish, 120); });
  document.addEventListener('selectionchange', remember);
  document.addEventListener('input', remember);
  document.addEventListener('compositionstart', function () { composing = true; });
  document.addEventListener('compositionend', function () { composing = false; remember(); });
})();
