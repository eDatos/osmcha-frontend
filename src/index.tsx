import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRoot } from "react-dom/client";
import { BrowserRouter as Router } from "react-router";
import { Toaster } from "sonner";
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
    <Router>
      <App />
      <Toaster position="top-right" />
    </Router>
    <ReactQueryDevtools initialIsOpen={false} />
  </QueryClientProvider>,
);
