import { Navigate, Route, Routes } from "react-router-dom";
import SiteLayout from "./components/SiteLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import WorkspaceLayout from "./components/WorkspaceLayout.jsx";
import { HomePage, LoginPage, RegisterPage, DestinationsPage, DestinationDetailPage, PackagesPage, PackageDetailPage, StoriesPage, TicketVerificationPage } from "./pages/PublicPages.jsx";
import { PassengerDashboard, BookingsPage, BookingPage, PaymentsPage, TicketsPage, TicketDetailPage, ReceiptsPage, ReceiptDetailPage, WishlistPage, ProfilePage } from "./pages/PassengerPages.jsx";
import { AdminDashboard, AdminBookingsPage, AdminDestinationsPage, AdminPackagesPage, AdminPassengersPage, AdminDocumentsPage, AdminModerationPage, AdminReportsPage } from "./pages/AdminPages.jsx";

export default function App() {
  return <Routes><Route element={<SiteLayout />}>
    <Route index element={<HomePage />} />
    <Route path="login" element={<LoginPage />} />
    <Route path="register" element={<RegisterPage />} />
    <Route path="destinations" element={<DestinationsPage />} />
    <Route path="destinations/:id" element={<DestinationDetailPage />} />
    <Route path="packages" element={<PackagesPage />} />
    <Route path="packages/:id" element={<PackageDetailPage />} />
    <Route path="stories" element={<StoriesPage />} />
    <Route path="tickets/verify/:token" element={<TicketVerificationPage />} />
    <Route element={<ProtectedRoute role="passenger" />}><Route path="passenger" element={<WorkspaceLayout />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<PassengerDashboard />} />
      <Route path="bookings" element={<BookingsPage />} />
      <Route path="bookings/:id" element={<BookingPage />} />
      <Route path="payments" element={<PaymentsPage />} />
      <Route path="tickets" element={<TicketsPage />} />
      <Route path="tickets/:id" element={<TicketDetailPage />} />
      <Route path="receipts" element={<ReceiptsPage />} />
      <Route path="receipts/:id" element={<ReceiptDetailPage />} />
      <Route path="wishlist" element={<WishlistPage />} />
      <Route path="profile" element={<ProfilePage />} />
    </Route></Route>
    <Route element={<ProtectedRoute role="admin" />}><Route path="admin" element={<WorkspaceLayout />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="bookings" element={<AdminBookingsPage />} />
      <Route path="destinations" element={<AdminDestinationsPage />} />
      <Route path="packages" element={<AdminPackagesPage />} />
      <Route path="passengers" element={<AdminPassengersPage />} />
      <Route path="documents" element={<AdminDocumentsPage />} />
      <Route path="moderation" element={<AdminModerationPage />} />
      <Route path="reports" element={<AdminReportsPage />} />
      <Route path="settings" element={<ProfilePage />} />
    </Route></Route>
    <Route path="*" element={<NotFound />} />
  </Route></Routes>;
}

function NotFound() {
  return <div className="container empty-state py-5"><i className="bi bi-compass" /><h1>Looks like this trail ends here.</h1><a href="/">Head back home</a></div>;
}
