/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // <--- ISSO É CRUCIAL. Diz: "Procure classes em todos arquivos dentro de src"
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}