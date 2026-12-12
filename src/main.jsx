import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import GuestRoute from "./routes/GuestRoute.jsx";
import Landing from "./pages/Landing.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import EditPdf from "./pages/EditPdf.jsx";
import Tools from "./pages/Tools.jsx";
import {
  // ForgotPassword,
  Login,
  Register,
  // ResetPassword,
} from "./pages/AuthPages.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Landing /> },
      {
        path: "login",
        element: (
          <GuestRoute>
            <Login />
          </GuestRoute>
        ),
      },
      {
        path: "register",
        element: (
          <GuestRoute>
            <Register />
          </GuestRoute>
        ),
      },
      // TODO: Re-enable forgot/reset password routes when email OTP flow is ready
      // {
      //   path: "forgot-password",
      //   element: (
      //     <GuestRoute>
      //       <ForgotPassword />
      //     </GuestRoute>
      //   ),
      // },
      // {
      //   path: "reset-password",
      //   element: (
      //     <GuestRoute>
      //       <ResetPassword />
      //     </GuestRoute>
      //   ),
      // },
      {
        path: "dashboard",
        element: (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: "edit/:id?",
        element: (
          <ProtectedRoute>
            <EditPdf />
          </ProtectedRoute>
        ),
      },
      {
        path: "tools",
        element: (
          <ProtectedRoute>
            <Tools />
          </ProtectedRoute>
        ),
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <DndProvider backend={HTML5Backend}>
          <RouterProvider router={router} />
        </DndProvider>
      </AuthProvider>
    </ToastProvider>
  </StrictMode>
);
