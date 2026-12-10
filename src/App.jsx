import React, { useState, useEffect } from 'react';
import GuestApp from './pages/GuestApp.jsx';
import LiveTvScreen from './pages/LiveTvScreen.jsx';
import AdminPanel from './pages/AdminPanel.jsx';

export default function App() {
  const [route, setRoute] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextPath) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route.startsWith('/tv')) {
    return <LiveTvScreen onNavigate={navigate} />;
  }

  if (route.startsWith('/admin')) {
    return <AdminPanel onNavigate={navigate} />;
  }

  return <GuestApp onNavigate={navigate} />;
}
