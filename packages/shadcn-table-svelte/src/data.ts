export type Person = {
  active: boolean;
  age: number;
  city: string;
  department: string;
  firstName: string;
  lastLogin: Date;
  lastName: string;
  salary: number;
  shiftStart: Date;
  skill: string;
  startDate: Date;
};

const firstNames = [
  'Ada',
  'Grace',
  'Alan',
  'Linus',
  'Barbara',
  'Ken',
  'Margaret',
  'Dennis',
];
const lastNames = [
  'Lovelace',
  'Hopper',
  'Turing',
  'Torvalds',
  'Liskov',
  'Thompson',
  'Hamilton',
  'Ritchie',
];
const cities = [
  'Seoul',
  'Busan',
  'Tokyo',
  'Berlin',
  'Lisbon',
  'Austin',
  'Nairobi',
];

const departments = ['Design', 'Engineering', 'Finance', 'Support'];
const skills = ['Go', 'Python', 'Rust', 'Svelte', 'TypeScript'];

/** The item at `index`, wrapped around the list. */
const pick = (list: readonly string[], index: number): string =>
  list[index % list.length]!;

/** Deterministic rows: the same count always gives the same people. */
export const makePeople = (count: number): Person[] =>
  Array.from({ length: count }, (_, i) => ({
    active: i % 3 !== 0,
    age: 20 + ((i * 7) % 45),
    city: pick(cities, i * 5),
    department: pick(departments, i),
    firstName: pick(firstNames, i),
    lastLogin: new Date(2026, 10, 1 + (i % 28), (i * 5) % 24, (i * 15) % 60),
    lastName: pick(lastNames, i * 3),
    salary: 40_000 + ((i * 7919) % 90_000),
    shiftStart: new Date(2026, 0, 1, 6 + (i % 12), (i % 2) * 30),
    skill: pick(skills, i * 2),
    startDate: new Date(2020 + (i % 6), (i * 5) % 12, 1 + ((i * 11) % 28)),
  }));
