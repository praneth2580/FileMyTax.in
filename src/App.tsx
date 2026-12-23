import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import MyTaxpayers from './pages/MyTaxpayers';
import Settings from './pages/Settings';
import StartFiling from './pages/StartFiling';
import SubmitTrack from './pages/SubmitTrack';
import TaxSummary from './pages/TaxSummary';

const App = () => (
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="taxpayers" element={<MyTaxpayers />} />
        <Route path="start-filing" element={<StartFiling />} />
        <Route path="documents" element={<Documents />} />
        <Route path="summary" element={<TaxSummary />} />
        <Route path="submit" element={<SubmitTrack />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;
