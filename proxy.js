import { NextResponse } from 'next/server';
import { verifyJWT } from './lib/auth';

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  
  const isAdminPath = pathname.startsWith('/admin');
  const isSubAdminPath = pathname.startsWith('/subadmin');
  const isClientPath = pathname.startsWith('/client');
  
  if (!isAdminPath && !isSubAdminPath && !isClientPath) {
    return NextResponse.next();
  }

  const token = request.cookies.get('token')?.value;

  // Determine fallback login options
  let fallbackLoginQuery = 'role=client';
  if (isAdminPath || isSubAdminPath) {
    fallbackLoginQuery = 'role=admin';
  }

  // If no token exists, redirect to login page
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('role', isAdminPath || isSubAdminPath ? 'admin' : 'client');
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const secret = process.env.JWT_SECRET || 'const_mgmt_jwt_secret_key_2026_super_secure';
  const decoded = await verifyJWT(token, secret);

  // If token is invalid/expired, clear the cookie and redirect to login
  if (!decoded) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('role', isAdminPath || isSubAdminPath ? 'admin' : 'client');
    const response = NextResponse.redirect(loginUrl);
    response.cookies.set('token', '', { maxAge: 0, path: '/' });
    return response;
  }

  const userRole = decoded.role;

  // Redirect users to their authorized dashboards if they try to access wrong roles' paths
  if (isAdminPath && userRole !== 'admin') {
    return redirectByRole(userRole, request);
  }
  if (isSubAdminPath && userRole !== 'sub-admin') {
    return redirectByRole(userRole, request);
  }
  if (isClientPath && userRole !== 'client') {
    return redirectByRole(userRole, request);
  }

  return NextResponse.next();
}

function redirectByRole(role, request) {
  let targetPath = '/client/dashboard';
  if (role === 'admin') {
    targetPath = '/admin/dashboard';
  } else if (role === 'sub-admin') {
    targetPath = '/subadmin/dashboard';
  }
  return NextResponse.redirect(new URL(targetPath, request.url));
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/subadmin/:path*',
    '/client/:path*',
  ],
};
