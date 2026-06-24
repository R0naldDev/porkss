import { withAuth } from 'next-auth/middleware';

export default withAuth({
  pages: {
    signIn: '/',
  },
  callbacks: {
    authorized: ({ token, req }) => {
      const path = req.nextUrl.pathname;
      if (!token) return false;

      if (path.startsWith('/admin')) {
        return token.role === 'ADMIN';
      }

      if (path.startsWith('/ventas')) {
        return token.role === 'ADMIN' || token.role === 'CAJERO';
      }

      return true;
    },
  },
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/mesas/:path*',
    '/comandas/:path*',
    '/ventas/:path*',
    '/admin/:path*',
  ],
};
