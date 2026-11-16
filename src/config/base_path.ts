// EDATOS-5941: path prefix the SPA is served under behind Traefik's stripprefix ("" at the root).
export const BASE_PATH = (window.env.OSMCHA_BASE_PATH || "")
  .replace(/\/+$/, "")
  .replace(/^(?=[^/])/, "/");

export const withBasePath = (path: string) => `${BASE_PATH}${path}`;
