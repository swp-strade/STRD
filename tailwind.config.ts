import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#152238", brand: "#0f766e", canvas: "#f3f6f8" }, boxShadow: { soft: "0 8px 30px rgba(15,23,42,.06)" } } },
  plugins: []
};
export default config;