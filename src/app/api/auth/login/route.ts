import { NextResponse } from 'next/server';
import { authenticate, isAuthConfigured } from '@/lib/auth';
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from '@/lib/session';

export async function POST(request: Request) {
  try {
    if (!isAuthConfigured()) {
      return NextResponse.json(
        {
          error:
            'Kullanıcı şifreleri sunucuda yapılandırılmamış. AUTH_USERS_JSON veya AUTH_PASSWORD_* ortam değişkenlerini kontrol edin.',
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username.trim() || !password.trim()) {
      return NextResponse.json(
        { error: 'Kullanıcı adı ve şifre gereklidir.' },
        { status: 400 }
      );
    }

    const user = authenticate(username, password);

    if (!user) {
      return NextResponse.json(
        { error: 'Geçersiz kullanıcı adı veya şifre!' },
        { status: 401 }
      );
    }

    const sessionToken = createSessionToken(user);
    if (!sessionToken) {
      return NextResponse.json(
        { error: 'Oturum güvenlik anahtarı yapılandırılmamış. SESSION_SECRET ayarını kontrol edin.' },
        { status: 503 }
      );
    }

    const response = NextResponse.json({ success: true, user });

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: 'Giriş yapılırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
