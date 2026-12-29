/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pub: {
          board: '#111915',
          panel: '#1b2420',
          slate: '#26382f',
          paper: '#f3e9d2',
          paperDark: '#ebe0c5',
          ink: '#1a1714',
          amber: '#d97706',
          stamp: '#c83e2b',
          brass: '#b08968',
          creamBorder: '#d4c5a3',
          gold: '#c99a2e',
          blood: '#9e231b',
        },
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        condensed: ['"Oswald"', 'Arial Narrow', 'sans-serif'],
        mono: ['"Space Mono"', 'Consolas', 'monospace'],
        sans: ['"Work Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        print: '5px 5px 0px #0a0d0b',
        'print-sm': '3px 3px 0px #0a0d0b',
        'print-lg': '8px 8px 0px #0a0d0b',
        'print-ink': '4px 4px 0px #1a1714',
      },
      keyframes: {
        confettiFall: {
          '0%': { transform: 'translateY(-10vh) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(110vh) rotate(720deg)', opacity: '0.25' },
        },
      },
      animation: {
        confettiFall: 'confettiFall 4.8s linear infinite',
      },
    },
  },
  plugins: [],
};
