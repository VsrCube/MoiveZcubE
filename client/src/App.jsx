import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Slide, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Loader from "./components/Loader";
import { UserProtection, AdminProtection } from "./components/ProtectedRoute";

const WelcomeLanding = lazy(() => import("./pages/WelcomeLanding"));
const Landing = lazy(() => import("./pages/Landing"));
const MovieDetails = lazy(() => import("./pages/MovieDetails"));
const MovieShows = lazy(() => import("./pages/MovieShows"));
const SeatsPage = lazy(() => import("./pages/SeatsPage"));
const Bookings = lazy(() => import("./pages/Bookings"));
const Favorites = lazy(() => import("./pages/Favorites"));
const Profile = lazy(() => import("./pages/Profile"));
const Admin = lazy(() => import("./pages/admin/Admin"));

const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const AdminLogin = lazy(() => import("./pages/auth/AdminLogin"));
const AdminRegister = lazy(() => import("./pages/auth/AdminRegister"));
const NotFound = lazy(() => import("./pages/NotFound"));

const STANDALONE_PATHS = ["/", "/login", "/register", "/admin/login", "/admin/register"];

function getBtnZone(pathname) {
  if (pathname === "/" || pathname === "/home" || pathname === "/movies") return "showcase";
  if (pathname.startsWith("/admin")) return "admin";
  return "user";
}

function AppShell() {
  const location = useLocation();
  const isStandalone = STANDALONE_PATHS.includes(location.pathname);
  const btnZone = getBtnZone(location.pathname);

  return (
    <div data-btn-zone={btnZone}>
      {!isStandalone && <Navbar />}
      <Suspense fallback={<Loader />}>
        <Routes location={location} key={location.pathname}>
            {/* Intro Landing Page & Public Movie Catalog */}
            <Route path="/" element={<WelcomeLanding />} />
            <Route path="/home" element={<Landing />} />
            <Route path="/movies" element={<Landing />} />
            <Route path="/movies/:id" element={<MovieDetails />} />
            <Route path="/shows/:movieId" element={<MovieShows />} />
            <Route path="/seats/:showId" element={<SeatsPage />} />

            {/* Separate Professional Auth Pages */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/register" element={<AdminRegister />} />

            {/* Protected Customer Routes */}
            <Route
              path="/bookings"
              element={
                <UserProtection>
                  <Bookings />
                </UserProtection>
              }
            />
            <Route
              path="/favorites"
              element={
                <UserProtection>
                  <Favorites />
                </UserProtection>
              }
            />
            <Route
              path="/profile"
              element={
                <UserProtection>
                  <Profile />
                </UserProtection>
              }
            />
            <Route
              path="/profile/edit"
              element={
                <UserProtection>
                  <Profile />
                </UserProtection>
              }
            />

            {/* Protected Admin Routes */}
            <Route
              path="/admin"
              element={
                <AdminProtection>
                  <Admin initialTab="overview" />
                </AdminProtection>
              }
            />
            <Route
              path="/admin/add-movie"
              element={
                <AdminProtection>
                  <Admin initialTab="movies" />
                </AdminProtection>
              }
            />
            <Route
              path="/admin/add-theatre"
              element={
                <AdminProtection>
                  <Admin initialTab="theatres" />
                </AdminProtection>
              }
            />
            <Route
              path="/admin/add-show"
              element={
                <AdminProtection>
                  <Admin initialTab="shows" />
                </AdminProtection>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <AdminProtection>
                  <Admin initialTab="bookings" />
                </AdminProtection>
              }
            />

            {/* Custom 404 Error Page */}
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
      </Suspense>
      {!isStandalone && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
        <ToastContainer
          position="bottom-right"
          theme="dark"
          transition={Slide}
          autoClose={2600}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
        />
      </BrowserRouter>
    </AuthProvider>
  );
}

