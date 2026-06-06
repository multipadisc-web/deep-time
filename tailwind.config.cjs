module.exports = {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      keyframes: {
        "glow-burst": {
          "0%": {
            opacity: "0",
            transform: "translate(-50%, -50%) scale(0.25)",
            boxShadow: "0 0 0 0 rgba(59, 130, 246, 0)"
          },
          "25%": {
            opacity: "1",
            transform: "translate(-50%, -50%) scale(0.75)",
            boxShadow: "0 0 28px 10px rgba(59, 130, 246, 0.4)"
          },
          "100%": {
            opacity: "0",
            transform: "translate(-50%, -50%) scale(2.4)",
            boxShadow: "0 0 90px 34px rgba(59, 130, 246, 0)"
          }
        }
      },
      animation: {
        "glow-burst": "glow-burst 0.6s ease-out forwards"
      }
    },
  },
  plugins: [],
};
