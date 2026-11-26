// Input validation for deploy.mjs (pure, so it can be unit tested).
export const validateSshTarget = (s) => /^[A-Za-z0-9_][A-Za-z0-9._-]*@[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(s);

export const validatePort = (s) => /^\d{1,5}$/.test(s) && Number(s) >= 1 && Number(s) <= 65535;
