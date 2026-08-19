import { and, eq, gt, lte } from "drizzle-orm";
import { sessions, users } from "../db/schema.js";
import { AppError } from "../utils/errors.js";
import { createSessionToken, hashSessionToken } from "../utils/session.js";
import {
  hashPassword,
  verifyPasswordWithoutUserLeak,
} from "./password.service.js";

const publicUserFields = {
  id: users.id,
  email: users.email,
  createdAt: users.createdAt,
};

function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

async function createSession(database, userId, sessionTtlMs) {
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + sessionTtlMs);

  await database.insert(sessions).values({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  return { token, expiresAt };
}

export function createAuthService({ db, initializeSettings, sessionTtlMs }) {
  async function cleanupExpiredSessions(now = new Date()) {
    return db
      .delete(sessions)
      .where(lte(sessions.expiresAt, now))
      .returning({ id: sessions.id });
  }

  return {
    async register({ email, password, timezone }) {
      const passwordHash = await hashPassword(password);
      await cleanupExpiredSessions();

      try {
        return await db.transaction(async (transaction) => {
          const [user] = await transaction
            .insert(users)
            .values({ email, passwordHash })
            .returning(publicUserFields);
          await initializeSettings(transaction, user.id, timezone);
          const session = await createSession(transaction, user.id, sessionTtlMs);

          return { user: toPublicUser(user), session };
        });
      } catch (error) {
        if (error?.code === "23505" || error?.cause?.code === "23505") {
          throw new AppError("An account with this email already exists.", {
            code: "EMAIL_TAKEN",
            statusCode: 409,
          });
        }
        throw error;
      }
    },

    async login({ email, password }) {
      await cleanupExpiredSessions();
      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const passwordValid = await verifyPasswordWithoutUserLeak(user?.passwordHash, password);

      if (!user || !passwordValid) {
        throw new AppError("Email or password is incorrect.", {
          code: "INVALID_CREDENTIALS",
          statusCode: 401,
        });
      }

      const session = await createSession(db, user.id, sessionTtlMs);
      return { user: toPublicUser(user), session };
    },

    async logout(token) {
      if (!token) return;
      await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
    },

    async resolveSession(token) {
      if (!token) return null;

      const now = new Date();
      await cleanupExpiredSessions(now);
      const [record] = await db
        .select(publicUserFields)
        .from(sessions)
        .innerJoin(users, eq(sessions.userId, users.id))
        .where(
          and(
            eq(sessions.tokenHash, hashSessionToken(token)),
            gt(sessions.expiresAt, now),
          ),
        )
        .limit(1);

      return record ? toPublicUser(record) : null;
    },

    cleanupExpiredSessions,
  };
}
