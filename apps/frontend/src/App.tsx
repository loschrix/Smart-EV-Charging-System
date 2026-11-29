import { lazy } from 'react';
import { Link, Route, Routes } from 'react-router';
import { AppLayout } from './components/app-layout';
import { Button } from './components/ui/button';
import { useLocale } from './i18n';
import { DashboardPage } from './pages/dashboard-page';

// Charts and the calendar are heavy, so they load only with their pages.
const EnergyPage = lazy(() => import('./pages/energy-page'));
const ChargingPage = lazy(() => import('./pages/charging-page'));
const ReservationsPage = lazy(() => import('./pages/reservations-page'));

function NotFoundPage() {
  const { t } = useLocale();
  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-3xl font-bold">{t('common.notFound')}</h1>
      <Button asChild>
        <Link to="/">{t('common.backHome')}</Link>
      </Button>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="energy" element={<EnergyPage />} />
        <Route path="charging" element={<ChargingPage />} />
        <Route path="reservations" element={<ReservationsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
