import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRoot } from "react-dom/client";
import { BrowserRouter as Router } from "react-router";
import { Toaster } from "sonner";
// EDATOS-5941: router basename from the runtime path prefix (window.env is loaded before this module).
import { BASE_PATH } from "./config/base_path.ts";
import { queryClient } from "./query/client.ts";

import "./assets/index.css";
// EDATOS-5829: styles for the external eDatos navbar (imported after index.css so they win by order)
import "./assets/edatos-navbar.css";

import { App } from "./app.tsx";

const container = document.getElementById("root");
if (!container) throw new Error("Root element not found");

const root = createRoot(container);
root.render(
  <QueryClientProvider client={queryClient}>
    <Router basename={BASE_PATH || undefined}>
      <App />
      <Toaster position="top-right" />
    </Router>
    <ReactQueryDevtools initialIsOpen={false} />
  </QueryClientProvider>,
);
