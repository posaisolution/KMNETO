'use server';

import { compare, hash } from 'bcryptjs';

import { auth } from '@/lib/auth';
import { messages } from '@/lib/i18n/messages';
import { isLocked, nextFailedLoginState } from '@/lib/login-lockout';
import { prisma } from '@/lib/prisma';
import { cambiarContrasenaSchema } from '@/lib/validation';

import type { AuthFormState } from './auth';

const authErrors = messages.auth.errors;
const copy = messages.plan.cuenta;

/**
 * Changes the password of the signed-in user. Verifies the current password
 * against the stored hash and shares the login lockout counters. JWT sessions
 * already issued stay valid until they expire: they cannot be revoked server-side.
 */
export async function cambiarContrasenaAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: authErrors.generic };

  const parsed = cambiarContrasenaSchema.safeParse({
    currentPassword: formData.get('currentPassword'),
    newPassword: formData.get('newPassword'),
    confirmPassword: formData.get('confirmPassword'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? authErrors.generic };
  }
  const { currentPassword, newPassword } = parsed.data;

  try {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, passwordHash: true, failedLogins: true, lockedUntil: true },
    });
    if (!user) return { error: authErrors.generic };

    if (isLocked(user.lockedUntil)) return { error: authErrors.locked };

    if (!(await compare(currentPassword, user.passwordHash))) {
      await prisma.user.update({
        where: { id: user.id },
        data: nextFailedLoginState(user.failedLogins),
      });
      return { error: copy.password.wrongCurrent };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hash(newPassword, 12), failedLogins: 0, lockedUntil: null },
    });
    return { success: copy.password.success };
  } catch (error) {
    console.error('cambiarContrasenaAction failed:', error instanceof Error ? error.name : 'unknown');
    return { error: authErrors.generic };
  }
}
