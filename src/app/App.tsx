import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import {
  ProfileSetupRoute,
  ProtectedRoute,
  PublicOnlyRoute,
  RoleRoute,
  RootRedirect,
} from './RouteGuards';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { CreateAccountPage } from '../features/auth/CreateAccountPage';
import { SignInPage } from '../features/auth/SignInPage';
import { AccountDisabledPage } from '../features/blocked/AccountDisabledPage';
import { CanteenDetailPage } from '../features/canteens/CanteenDetailPage';
import { CanteensPage } from '../features/canteens/CanteensPage';
import { FeedPage } from '../features/feed/FeedPage';
import { FoodDetailPage } from '../features/food-detail/FoodDetailPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { ProfileSetupPage } from '../features/profile/ProfileSetupPage';

// Code-split staff and admin routes (FRONTEND_GUIDE.md)
const StaffDashboardPage = lazy(() =>
  import('../features/staff/StaffDashboardPage').then((m) => ({ default: m.StaffDashboardPage })),
);
const MenuItemEditorPage = lazy(() =>
  import('../features/staff/MenuItemEditorPage').then((m) => ({ default: m.MenuItemEditorPage })),
);
const AdminDashboardPage = lazy(() =>
  import('../features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/blocked" element={<AccountDisabledPage />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/create-account" element={<CreateAccountPage />} />
            </Route>

            <Route element={<ProfileSetupRoute />}>
              <Route path="/setup-profile" element={<ProfileSetupPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/feed" element={<FeedPage />} />
              <Route path="/food/:itemId" element={<FoodDetailPage />} />
              <Route path="/canteens" element={<CanteensPage />} />
              <Route path="/canteens/:canteenId" element={<CanteenDetailPage />} />
              <Route path="/profile" element={<ProfilePage />} />

              <Route element={<RoleRoute allowedRoles={['canteen_staff', 'admin']} />}>
                <Route
                  path="/staff"
                  element={
                    <Suspense fallback={<LoadingScreen label="Loading staff workspace..." />}>
                      <StaffDashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/staff/menu/new"
                  element={
                    <Suspense fallback={<LoadingScreen label="Loading editor..." />}>
                      <MenuItemEditorPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/staff/menu/:itemId/edit"
                  element={
                    <Suspense fallback={<LoadingScreen label="Loading editor..." />}>
                      <MenuItemEditorPage />
                    </Suspense>
                  }
                />
              </Route>

              <Route element={<RoleRoute allowedRoles={['admin']} />}>
                <Route
                  path="/admin"
                  element={
                    <Suspense fallback={<LoadingScreen label="Loading admin console..." />}>
                      <AdminDashboardPage />
                    </Suspense>
                  }
                />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
