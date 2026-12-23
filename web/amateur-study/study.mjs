import {count, studyPlan, toCsv} from './plan.mjs';

const byId = id => document.getElementById(id);
const {level, pace, day, sections, toggle} = Object.fromEntries(
  ['level', 'pace', 'day', 'sections', 'toggle'].map(id => [id, byId(id)]));
const node = (tag, text) => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

function start(bank) {
  let days;
  const total = items => items.reduce((sum, section) => sum + count(section), 0);
  byId('edition').textContent = 'ISED banks checked ' + bank.checked + ' · ' +
    total(bank.basic) + ' Basic questions · ' + total(bank.advanced) + ' Advanced questions';

  function showDay() {
    const list = byId('ranges');
    list.replaceChildren();
    let title;
    for (const row of days[day.selectedIndex]) {
      if (row.title !== title) list.append(node('h3', row.title));
      title = row.title;
      const range = node('div', row.first === row.last ? row.first : row.first + ' to ' + row.last);
      range.append(node('span', row.count));
      list.append(range);
    }
  }

  function update() {
    const selected = bank[level.value].filter(section => byId(section.code).checked);
    toggle.textContent = selected.length ? 'Clear all' : 'Select all';
    days = studyPlan(selected, Number(pace.value));
    byId('results').hidden = !days.length;
    byId('summary').textContent = days.length
      ? total(selected) + ' questions · ' + days.length + (days.length === 1 ? ' day' : ' days')
      : 'Select a section to start planning.';
    day.replaceChildren(...days.map((ranges, i) => {
      const n = ranges.reduce((sum, range) => sum + range.count, 0);
      return new Option('Day ' + (i + 1) + ' · ' + n + (n === 1 ? ' question' : ' questions'), i + 1);
    }));
    if (days.length) showDay();
  }

  function setBank() {
    const query = level.value === 'advanced' ? '?p_level_id=1' : '';
    for (const id of ['study', 'lookup', 'exam']) byId(id).search = query;
    const topics = bank[level.value];
    const max = Math.max(...topics.map(count));
    sections.replaceChildren(...topics.map(section => {
      const label = node('label', '');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.id = section.code;
      box.checked = true;
      const bar = node('div', '');
      bar.style.width = (100 * count(section) / max) + '%';
      label.append(box, node('b', section.code), node('span', section.title), node('strong', count(section)), bar);
      return label;
    }));
    update();
  }

  level.addEventListener('change', setBank);
  pace.addEventListener('change', update);
  sections.addEventListener('change', update);
  day.addEventListener('change', showDay);
  toggle.addEventListener('click', () => {
    const check = !days.length;
    for (const box of sections.querySelectorAll('input')) box.checked = check;
    update();
  });
  byId('export').addEventListener('click', () => {
    const file = new Blob([toCsv(days, bank.checked)], {type: 'text/csv;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'ised-' + level.value + '-study-plan.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  setBank();
  byId('loading').hidden = true;
  byId('planner').hidden = false;
}

try {
  const response = await fetch('./bank.json');
  if (!response.ok) throw new Error('Could not load question index');
  start(await response.json());
} catch {
  byId('loading').textContent = 'The index could not load. Reload this page or use the ISED links above.';
}
