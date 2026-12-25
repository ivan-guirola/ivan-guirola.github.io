interface Listed {
  id: string;
  data: { date: Date; inDevelopment?: boolean };
}

/** The order of the project list: finished projects first, then newest first. */
export function byListOrder(a: Listed, b: Listed) {
  return (
    Number(!!a.data.inDevelopment) - Number(!!b.data.inDevelopment) ||
    b.data.date.valueOf() - a.data.date.valueOf() ||
    a.id.localeCompare(b.id)
  );
}

/** Where a project leads: its live demo on this site, or its repository when there is no demo. */
export function projectHref(data: { demo?: string; repo?: string }) {
  if (data.demo) return new URL(data.demo).pathname;
  return data.repo ?? '/projects/';
}
