import { nanoid } from "nanoid";

/** Short, URL-safe unique id for cards, sessions, log entries, etc. */
export function uid(prefix = ""): string {
  const id = nanoid(10);
  return prefix ? `${prefix}_${id}` : id;
}