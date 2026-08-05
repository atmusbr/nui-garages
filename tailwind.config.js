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
        // Gradiente diagonal "cartão" — mesma identidade visual do doors (painel
        // centralizado). Usado pelo AdminPanel/WorksEditor/Dialog.
        default:
          "linear-gradient(to bottom right, rgb(var(--from) / var(--tw-bg-opacity, 0.9)), rgb(var(--to) / var(--tw-bg-opacity, 0.9)))",
        // Gradiente ancorado à esquerda, exclusivo do HUD do jogador (painel fica
        // na borda esquerda da tela, não centralizado como o admin).
        "hud-default":
          "linear-gradient(to right, rgb(var(--from) / var(--tw-bg-opacity, 0.9)), rgb(var(--to) / 0) 60%)",
        "shadow-circle":
          "radial-gradient(circle, rgb(var(--main)), rgb(var(--main) / 0) 75%)",
        "shadow-circle-grayscale":
          "radial-gradient(circle, rgb(200 200 200), rgb(200 200 200 / 0) 75%)",
      },
      keyframes: {
        dash: {
          "0%": { strokeDasharray: "1, 200", strokeDashoffset: "0" },
          "50%": { strokeDasharray: "89, 200", strokeDashoffset: "-35" },
          "100%": { strokeDasharray: "89, 200", strokeDashoffset: "-124" },
        },
        progress: {
          "0%": { width: "100%" },
          "100%": { width: "0%" },
        },
        rotate: {
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        dash: "dash 1.75s ease-in-out infinite",
        progress: "progress var(--timeout, 5s) linear",
        rotate: "rotate 1.5s linear infinite",
      },
      // Painel admin (AdminPanel/WorksEditor) usa "ring-1"/"border" em rem para
      // escalar junto com o font-size responsivo do :root — mesmo ajuste do doors.
      ringWidth: {
        1: "0.0625rem",
      },
      borderWidth: {
        DEFAULT: "0.0625rem",
      },
    },
  },
  plugins: [],
};
