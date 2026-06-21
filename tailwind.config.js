/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Manrope",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
          '"Apple Color Emoji"',
          '"Segoe UI Emoji"',
          '"Segoe UI Symbol"',
          '"Noto Color Emoji"',
        ],
      },
      colors: {
        main: "rgb(var(--main) / <alpha-value>)",
        mainText: "rgb(var(--mainText) / <alpha-value>)",
        mainHover: "rgb(var(--mainHover) / <alpha-value>)",
        from: "rgb(var(--from) / <alpha-value>)",
        to: "rgb(var(--to) / <alpha-value>)",
        "accept-letter": "rgb(var(--accept-letter) / <alpha-value>)",
        "accept-background": "rgb(var(--accept-background) / <alpha-value>)",
        "accept-backgroundHover":
          "rgb(var(--accept-backgroundHover) / <alpha-value>)",
        "reject-letter": "rgb(var(--reject-letter) / <alpha-value>)",
        "reject-background": "rgb(var(--reject-background) / <alpha-value>)",
        "reject-backgroundHover":
          "rgb(var(--reject-backgroundHover) / <alpha-value>)",
      },
      backgroundImage: {
        // Gradiente ancorado à esquerda (o painel fica na borda esquerda).
        default:
          "linear-gradient(to right, rgb(var(--from) / var(--tw-bg-opacity, 0.9)), rgb(var(--to) / 0) 60%)",
        "shadow-circle":
          "radial-gradient(circle, rgb(var(--main)), rgb(var(--main) / 0) 75%)",
        "shadow-circle-grayscale":
          "radial-gradient(circle, rgb(200 200 200), rgb(200 200 200 / 0) 75%)",
      },
    },
  },
  plugins: [],
};
