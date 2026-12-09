export const DURATION_SECONDS = 100 * 60;
export const PASSING = { TWK: 65, TIU: 80, TKP: 166 } as const;
export const MAXIMUM = { TWK: 150, TIU: 175, TKP: 225 } as const;

export const isPassing = (s: { TWK: number; TIU: number; TKP: number }) =>
  s.TWK >= PASSING.TWK && s.TIU >= PASSING.TIU && s.TKP >= PASSING.TKP;
