import { Outlet } from 'react-router-dom';

export function RootLayout() {
  return (
    <div className="rv-app">
      <Outlet />
    </div>
  );
}
