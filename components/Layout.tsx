
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  role: 'ADMIN' | 'STUDENT';
  onSwitchRole: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, title, role, onSwitchRole }) => {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-indigo-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <h1 className="text-xl font-bold tracking-tight">{title}</h1>
          </div>
          <button 
            onClick={onSwitchRole}
            className="text-sm bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            {role === 'ADMIN' ? 'Student View' : 'Admin Login'}
          </button>
        </div>
      </header>

      <main className="flex-grow container mx-auto px-4 py-8 max-w-7xl">
        {children}
      </main>

      <footer className="bg-slate-100 py-6 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          &copy; PLMGSS IT Support Booking Portal. Powered by Gemini AI.
        </div>
      </footer>
    </div>
  );
};

export default Layout;
