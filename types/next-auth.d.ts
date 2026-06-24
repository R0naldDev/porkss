import 'next-auth';
import 'next-auth/jwt';

type AppRole = 'ADMIN' | 'CAJERO' | 'MESERO';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: AppRole;
    };
  }

  interface User {
    role: AppRole;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: AppRole;
    id: string;
  }
}
