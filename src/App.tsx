import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import MovieDetails from "./pages/MovieDetails";
import AdminGuard from "./components/AdminGuard";
import PriceManager from "@/pages/PriceManager";

import BannerManager from "./pages/BannerManager";
import Analytics from "./pages/Analytics";
import MovieManager from "./pages/MovieManager";
import ShowtimeManager from "./pages/ShowtimeManager";
import ShowtimeUploader from "./pages/ShowtimeUploader";
import CinemaManager from "./pages/CinemaManager";
import UserManager from "./pages/UserManager";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
<Route
  path="/admin/prices"
  element={
    <AdminGuard requireAdmin>
      <PriceManager />
    </AdminGuard>
  }
/>
          <Route path="/admin" element={<AdminGuard><Analytics /></AdminGuard>} />
          <Route path="/admin/cinemas" element={<AdminGuard requiredPermission="cinemas"><CinemaManager /></AdminGuard>} />
          <Route path="/admin/branches" element={<AdminGuard requiredPermission="cinemas"><CinemaManager /></AdminGuard>} />
          <Route path="/admin/banners" element={<AdminGuard requiredPermission="banners"><BannerManager /></AdminGuard>} />
          <Route path="/admin/movies" element={<AdminGuard requiredPermission="movies"><MovieManager /></AdminGuard>} />
          <Route path="/admin/showtimes" element={<AdminGuard requiredPermission="showtimes"><ShowtimeManager /></AdminGuard>} />
          <Route path="/admin/showtimes/upload" element={<AdminGuard requiredPermission="showtimes"><ShowtimeUploader /></AdminGuard>} />
          <Route path="/admin/users" element={<AdminGuard requireAdmin><UserManager /></AdminGuard>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
