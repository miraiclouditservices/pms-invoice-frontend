'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isPublicRoute = (path: string | null) => {
    if (!path) return false;
    return (
      path === '/' ||
      path === '/login' ||
      path === '/privacy-policy' ||
      path.startsWith('/privacy-policy') ||
      path.startsWith('/invoices/pay') ||
      path.startsWith('/visitors/pass') ||
      path.startsWith('/services') ||
      path.startsWith('/about')
    );
  };

  const isPublic = isPublicRoute(pathname);
  const handleCloseSidebar = useCallback(() => setSidebarOpen(false), []);
  const handleToggleSidebar = useCallback(() => setSidebarOpen((prev) => !prev), []);

  useEffect(() => {
    if (!loading && !user && !isPublic) {
      router.push('/login');
    }
  }, [user, loading, isPublic, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  let content: React.ReactNode = null;

  if (isPublic) {
    // Public pages render without the PMS admin sidebar/topbar
    content = <>{children}</>;
  } else if (loading) {
    content = (
      <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}></div>
          <p className="mt-3 text-secondary fw-semibold">Connecting to PMS Multi-Tenant SaaS...</p>
        </div>
      </div>
    );
  } else if (user) {
    content = (
      <div className="d-flex flex-column min-vh-100">
        {sidebarOpen && (
          <div
            className="pms-sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        <Sidebar isOpen={sidebarOpen} onClose={handleCloseSidebar} />
        <Topbar onMenuClick={handleToggleSidebar} />
        <main className="pms-main-content flex-grow-1">
          {children}
        </main>
      </div>
    );
  }

  return (
    <>
      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{ top: 20, right: 20, zIndex: 99999 }}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '0.875rem',
            fontWeight: 500,
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 4px 10px -4px rgba(15, 23, 42, 0.06)',
            maxWidth: '380px',
          },
          error: {
            iconTheme: { primary: '#DC2626', secondary: '#FFFFFF' },
            style: {
              background: '#FEF2F2',
              color: '#991B1B',
              border: '1px solid #FECACA',
            },
          },
          success: {
            iconTheme: { primary: '#16A34A', secondary: '#FFFFFF' },
            style: {
              background: '#F0FDF4',
              color: '#166534',
              border: '1px solid #BBF7D0',
            },
          },
        }}
      />
      {content}
    </>
  );
};
