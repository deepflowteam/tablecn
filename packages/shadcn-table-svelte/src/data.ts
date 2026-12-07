export type Person = {
  city: string;
  firstName: string;
  lastName: string;
  salary: number;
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

/** Deterministic rows: the same count always gives the same people. */
export const makePeople = (count: number): Person[] =>
  Array.from({ length: count }, (_, i) => ({
    city: cities[(i * 5) % cities.length],
    firstName: firstNames[i % firstNames.length],
    lastName: lastNames[(i * 3) % lastNames.length],
    salary: 40_000 + ((i * 7919) % 90_000),
  }));
