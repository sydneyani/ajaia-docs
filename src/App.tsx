import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { MenuIcon } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { UploadDialog } from './components/UploadDialog';
import { LibraryProvider } from './library';
import { EditorPage } from './pages/EditorPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </BrowserRouter>
  );
}

function Root() {
  const { ready, user } = useAuth();
  if (!ready) {
    return (
      <div className="splash">
        <p>Opening Ajaia Docs…</p>
      </div>
    );
  }
  if (!user) return <LoginPage />;
  return (
    <LibraryProvider>
      <Shell />
    </LibraryProvider>
  );
}

function Shell() {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="app-shell">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <button type="button" className="mobile-toggle icon-btn" aria-label="Open documents" onClick={() => setNavOpen(true)}>
        <MenuIcon />
      </button>
      {navOpen ? (
        <button type="button" className="sidebar-backdrop" aria-label="Close documents" onClick={() => setNavOpen(false)} />
      ) : null}
      <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
      <main id="content" className="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/d/:id" element={<EditorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <UploadDialog />
    </div>
  );
}
