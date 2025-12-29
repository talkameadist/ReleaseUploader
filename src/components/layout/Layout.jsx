import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Music2, Disc, Users } from 'lucide-react';

export default function Layout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/releases" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-lg bg-neutral-900 flex items-center justify-center group-hover:bg-neutral-800 transition-colors">
                <Music2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-neutral-900">קמע - קבוצת מוזיקה עצמאית</h1>
              </div>
            </Link>

            <nav className="flex items-center gap-6">
              <Link
                to="/releases"
                className={`text-sm font-medium transition-colors ${
                  location.pathname === '/releases'
                    ? 'text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Disc className="w-4 h-4" />
                  ההפצות שלי
                </div>
              </Link>
              <Link
                to="/settings/contributors"
                className={`text-sm font-medium transition-colors ${
                  location.pathname === '/settings/contributors'
                    ? 'text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  ניהול תורמים
                </div>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-neutral-200 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-6 text-center text-sm text-neutral-500">
          <p>קמע - קבוצת מוזיקה עצמאית</p>
        </div>
      </footer>
    </div>
  );
}
