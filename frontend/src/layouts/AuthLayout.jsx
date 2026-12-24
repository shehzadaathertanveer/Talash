import { Outlet } from 'react-router-dom';

const AuthLayout = () => (
  <div className="relative isolate mx-auto flex min-h-[calc(100vh-8rem)] max-w-6xl items-center justify-center px-4 py-14 sm:px-6">
    <div className="pointer-events-none absolute top-10 left-1/2 -z-10 h-80 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-lime-400/15 blur-[110px]" />
    <div className="w-full max-w-md">
      <Outlet />
    </div>
  </div>
);

export default AuthLayout;
