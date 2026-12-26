/** Port: source of the current time, so rules about dates can be tested. */
export interface Clock {
  now(): Date
}
