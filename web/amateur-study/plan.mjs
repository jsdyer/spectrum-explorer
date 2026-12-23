// Each size is the number of consecutive ISED question IDs in a subsection.
export const count = section => section.sizes.reduce((sum, n) => sum + n, 0);
const three = n => String(n).padStart(3, '0');

export function studyPlan(sections, pace) {
  if (!Number.isInteger(pace) || pace < 1) throw new RangeError('Choose a positive study pace');
  const days = [];
  let left = 0;
  for (const {code, title, sizes} of sections) {
    for (const [index, size] of sizes.entries()) {
      const group = code + '-' + three(index + 1);
      for (let first = 1; first <= size;) {
        if (!left) {
          days.push([]);
          left = pace;
        }
        const n = Math.min(size - first + 1, left);
        days.at(-1).push({title, first: group + '-' + three(first),
          last: group + '-' + three(first + n - 1), count: n});
        first += n;
        left -= n;
      }
    }
  }
  return days;
}

export function toCsv(days, checked) {
  const lines = ['day,section_name,first_question,last_question,questions,bank_checked'];
  for (const [i, ranges] of days.entries()) {
    for (const {title, first, last, count} of ranges) {
      lines.push([i + 1, '"' + title.replaceAll('"', '""') + '"', first, last, count, checked].join(','));
    }
  }
  return lines.join('\r\n') + '\r\n';
}
