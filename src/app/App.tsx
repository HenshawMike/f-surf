import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { ThemeProvider } from './ThemeContext';
import {
  ProfileSetupRoute,
  ProtectedRoute,
  PublicOnlyRoute,
  RootRedirect,
} from './RouteGuards';
import { SignInPage } from '../features/auth/SignInPage';
import { AccountDisabledPage } from '../features/blocked/AccountDisabledPage';
import { CanteenDetailPage } from '../features/canteens/CanteenDetailPage';
import { CanteensPage } from '../features/canteens/CanteensPage';
import { FeedPage } from '../features/feed/FeedPage';
import { FoodDetailPage } from '../features/food-detail/FoodDetailPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { ProfileSetupPage } from '../features/profile/ProfileSetupPage';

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
      <ThemeProvider>
        <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/blocked" element={<AccountDisabledPage />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/create-account" element={<Navigate to="/sign-in" replace />} />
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
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
