import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/layout/Layout';
import Releases from './pages/Releases';
import NewRelease from './pages/NewRelease';
import ReleaseTypeSelection from './pages/ReleaseTypeSelection';
import ReleaseUpload from './pages/ReleaseUpload';
import ContributorSettings from './pages/ContributorSettings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/releases" replace />} />
            <Route path="/releases" element={<Releases />} />
            <Route path="/release-type" element={<ReleaseTypeSelection />} />
            <Route path="/release-upload" element={<ReleaseUpload />} />
            <Route path="/new-release" element={<NewRelease />} />
            <Route path="/settings/contributors" element={<ContributorSettings />} />
          </Routes>
        </Layout>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
