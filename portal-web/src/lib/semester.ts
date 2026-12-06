function parseSemesterOrder(semester: string): number {
  const match = /HK(\d+)\s+(\d{4})/i.exec(semester);
  if (!match) return 0;
  return Number(match[2]) * 10 + Number(match[1]);
}

export function compareSemester(a: string, b: string): number {
  const diff = parseSemesterOrder(a) - parseSemesterOrder(b);
  return diff !== 0 ? diff : a.localeCompare(b);
}
