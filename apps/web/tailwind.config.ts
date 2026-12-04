import type { Config } from 'tailwindcss';

export default {
  // Set by public/theme.js. Only the public site (`.site`) reacts to it.
  darkMode: ['selector', ':root[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      fontFamily: {
        // 'Inter Fallback' is metric-matched to Inter (see index.css), so the
        // swap when the web font lands does not move the page.
        sans: ['Inter', 'Inter Fallback', 'system-ui', 'sans-serif'],
        // Headline face for the public site. Use it through the `.display`
        // class, which also sets the width axis and the weight.
        display: ['Archivo', 'Archivo Fallback', 'Arial', 'sans-serif'],
      },
      colors: {
        // TradeFx brand orange on white. 600 is the primary fill (buttons,
        // active states); 700+ are the text-on-white tints that clear WCAG AA.
        brand: {
          50: '#fff5f1',
          100: '#ffe7dd',
          200: '#ffcdb8',
          300: '#ffae8a',
          400: '#ff8e5c',
          500: '#f26a33',
          600: '#e35728',
          700: '#b8431b',
          800: '#933515',
          900: '#772c12',
        },
        /*
         * Dashboard accent — the blue from the reference design (OxaPay-style).
         * Used only inside the authenticated dashboards (/dashboard, /app); the
         * marketing site keeps brand orange.
         *   700 = primary (#2938C9)  ·  500 = secondary (#3478F6)  ·  100 = light tint
         */
        dash: {
          50: '#EEF3FF',
          100: '#E7F0FF',
          200: '#CBD9FB',
          300: '#A9C2F7',
          400: '#6E98F2',
          500: '#3478F6',
          600: '#2E54D4',
          700: '#2938C9',
          800: '#2230A0',
          900: '#1E2A82',
        },
        /*
         * Public site, light and dark. Values live in index.css.
         *
         *   page, sunk, panel, raise   surfaces, back to front
         *   fg, soft, faint            text, strongest to quietest
         *   action                     buttons, selection, and what the bot did
         *   price                      the gold price
         */
        page: 'rgb(var(--page) / <alpha-value>)',
        sunk: 'rgb(var(--sunk) / <alpha-value>)',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        raise: 'rgb(var(--raise) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        fg: 'rgb(var(--fg) / <alpha-value>)',
        soft: 'rgb(var(--soft) / <alpha-value>)',
        faint: 'rgb(var(--faint) / <alpha-value>)',
        action: {
          DEFAULT: 'rgb(var(--action) / <alpha-value>)',
          text: 'rgb(var(--action-text) / <alpha-value>)',
        },
        price: {
          DEFAULT: 'rgb(var(--price) / <alpha-value>)',
          down: 'rgb(var(--price-down) / <alpha-value>)',
        },
        good: 'rgb(var(--good) / <alpha-value>)',
        bad: 'rgb(var(--bad) / <alpha-value>)',
        warn: 'rgb(var(--warn) / <alpha-value>)',
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        // Soft, neutral, small — the lift that separates a "designed" card from
        // a flat bordered box. Two stacked low-alpha layers read as real depth
        // without the heavy drop shadow that looks cheap.
        card: '0 1px 2px 0 rgb(16 24 40 / 0.04), 0 1px 3px 0 rgb(16 24 40 / 0.05)',
        'card-hover':
          '0 6px 16px -4px rgb(16 24 40 / 0.10), 0 3px 8px -4px rgb(16 24 40 / 0.06)',
        tile: '0 1px 2px 0 rgb(16 24 40 / 0.05)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
