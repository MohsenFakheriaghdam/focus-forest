import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { appRoutes } from "./routes.jsx";

const browserRouter = createBrowserRouter(appRoutes);

export function AppRouter({ router = browserRouter }) {
  return <RouterProvider router={router} />;
}
