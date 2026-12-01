import React from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { Toast } from './components/common/Toast.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Scanner } from './pages/Scanner.jsx';
import { Results } from './pages/Results.jsx';
import { Comparison } from './pages/Comparison.jsx';
import { History } from './pages/History.jsx';
import { Settings } from './pages/Settings.jsx';
import { About } from './pages/About.jsx';

function PageRouter() {
  const { activePage } = useApp();

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'scanner':
        return <Scanner />;
      case 'results':
        return <Results />;
      case 'comparison':
        return <Comparison />;
      case 'history':
        return <History />;
      case 'settings':
        return <Settings />;
      case 'about':
        return <About />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activePage}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        {renderPage()}
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppProvider>
          <AppLayout>
            <PageRouter />
          </AppLayout>
          <Toast />
        </AppProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
