import argon2 from "argon2";

const argonOptions = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
});

const dummyHashPromise = argon2.hash("focus-forest-dummy-password", argonOptions);

export function hashPassword(password) {
  return argon2.hash(password, argonOptions);
}

export function verifyPassword(passwordHash, password) {
  return argon2.verify(passwordHash, password);
}

export async function verifyPasswordWithoutUserLeak(passwordHash, password) {
  return verifyPassword(passwordHash ?? (await dummyHashPromise), password);
}
