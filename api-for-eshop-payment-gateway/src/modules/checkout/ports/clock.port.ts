export const clockPort = 'ClockPort';

export interface ClockPort {
  now(): Date;
}
