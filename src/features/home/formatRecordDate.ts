function padTwo(value: number | string): string {
  return String(value).padStart(2, '0');
}

export function formatRecordDate(rawDate: string): string {
  const trimmed = rawDate.trim();
  if (!trimmed) {
    return 'Sin fecha';
  }

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:$|T|\s)/.exec(trimmed);
  if (isoMatch) {
    return `${padTwo(isoMatch[3])}/${padTwo(isoMatch[2])}/${isoMatch[1]}`;
  }

  const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    return `${padTwo(dmyMatch[1])}/${padTwo(dmyMatch[2])}/${dmyMatch[3]}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return `${padTwo(parsed.getDate())}/${padTwo(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
  }

  return trimmed;
}
