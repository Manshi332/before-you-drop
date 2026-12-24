import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Builds one self-contained dist/index.html that any static host can serve.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
