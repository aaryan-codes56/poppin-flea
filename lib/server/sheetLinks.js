// Google Sheets shows a cell holding several URLs as ONE link (all of them
// glued together), which opens nothing useful. These text runs make each URL
// in the cell its own link. Pure function, unit-tested.

export function linkRuns(text) {
  const s = String(text ?? '');
  const runs = [];
  const re = /https?:\/\/\S+/g;
  let m;
  while ((m = re.exec(s))) {
    if (!runs.length && m.index > 0) runs.push({ startIndex: 0, format: {} });
    runs.push({ startIndex: m.index, format: { link: { uri: m[0] } } });
    const end = m.index + m[0].length;
    if (end < s.length) runs.push({ startIndex: end, format: {} });
  }
  return runs;
}
