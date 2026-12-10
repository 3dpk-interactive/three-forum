import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       "/api": {
//         target: "http://localhost:3000",
//         changeOrigin: true
//       }
//     }
//   }
// });

export default defineConfig(({ mode }) => {

	return {
		plugins: [react()],
		define: {
			"process.browser": true,
		},
		server: {
			proxy: {
				"/api": {
					target: mode === "development" ?
					"http://localhost:3000"
						:
					"https://three-forum-api.3dpk.co.uk",
					changeOrigin: true,
					// rewrite: (path) => path.replace(/^\/api/, ""), // remove /api prefix
				},
			},
		},
		build: {
			rolldownOptions: {
				output: {
					minify: {
						compress: {
							dropConsole: true,
						},
					},
				},
			},
		},
	};
});