import { betterAuth } from 'better-auth';
import { headers } from 'next/headers';
import { pool, query, type UserRecord } from '@/lib/db';
import { UnauthorizedError } from '@/lib/api-response';

const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const vercelOrigins = [
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
].filter((origin): origin is string => Boolean(origin));

export const auth = betterAuth({
  database: pool,
  // Production and Preview store the Better Auth secret under BETTER_AUTH_KEY.
  secret: process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_KEY,
  baseURL: process.env.BETTER_AUTH_URL || (vercelUrl ? `https://${vercelUrl}` : 'http://localhost:3000'),
  trustedOrigins: [...vercelOrigins, 'https://*.vercel.app'],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  advanced: {
    database: {
      generateId: 'uuid',
    },
  },
  // Existing app tables: users(id TEXT, full_name, avatar_url, ...)
  user: {
    modelName: 'users',
    fields: {
      name: 'full_name',
      image: 'avatar_url',
      emailVerified: 'email_verified',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  session: {
    fields: {
      expiresAt: 'expires_at',
      userId: 'user_id',
      ipAddress: 'ip_address',
      userAgent: 'user_agent',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  account: {
    fields: {
      accountId: 'account_id',
      providerId: 'provider_id',
      userId: 'user_id',
      accessToken: 'access_token',
      refreshToken: 'refresh_token',
      idToken: 'id_token',
      accessTokenExpiresAt: 'access_token_expires_at',
      refreshTokenExpiresAt: 'refresh_token_expires_at',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  verification: {
    fields: {
      expiresAt: 'expires_at',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await query(
            'INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',
            [user.id]
          );
        },
      },
    },
  },
});

/** Returns the signed-in user for the current request, or null. */
export async function getSessionUser(): Promise<UserRecord | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.name,
    avatarUrl: session.user.image ?? null,
  };
}

/** Returns the signed-in user or throws a 401-mapped UnauthorizedError. */
export async function requireUser(): Promise<UserRecord> {
  const user = await getSessionUser();
  if (!user) throw new UnauthorizedError();
  return user;
}
