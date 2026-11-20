// One shared, gentle motion vocabulary. Keep everything short and quiet.
export const ease = [0.22, 1, 0.36, 1] as const; // soft ease-out

export const slideEnter = { duration: 0.45, ease };
export const slideExit = { duration: 0.22, ease };
export const revealTransition = { duration: 0.5, ease };
