/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['selector', '[data-theme="cinema"]'],
  theme: {
    extend: {
      colors: {
        page: 'var(--color-page)',
        canvas: 'var(--bg-canvas)',
        sidebar: 'var(--bg-sidebar)',
        surface: 'var(--bg-surface)',
        'surface-hover': 'var(--bg-surface-hover)',
        'surface-sunken': 'var(--bg-surface-sunken)',
        subtle: 'var(--bg-subtle)',
        ink: 'var(--color-ink)',
        brand: 'var(--color-brand)',
        line: 'var(--color-line)',
        caution: 'var(--color-caution)',
        navy: 'var(--color-navy)',
        'accent-blue': 'var(--accent-blue)',
        'accent-blue-bg': 'var(--accent-blue-bg)',
        'accent-plum': 'var(--accent-plum)',
        'accent-plum-bg': 'var(--accent-plum-bg)',
        'accent-gold': 'var(--accent-gold)',
        'accent-gold-bg': 'var(--accent-gold-bg)',

        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        'text-on-dark': 'var(--text-on-dark)',

        'border-subtle': 'var(--border-subtle)',
        'border-strong': 'var(--border-strong)',

        'accent-ink': 'var(--accent-ink)',
        'brand-soft': 'var(--brand-soft)',
        'accent-forest': 'var(--accent-forest)',
        'accent-forest-bg': 'var(--accent-forest-bg)',
        'accent-amber': 'var(--accent-amber)',
        'accent-amber-bg': 'var(--accent-amber-bg)',
        'accent-danger': 'var(--accent-danger)',
        'accent-danger-bg': 'var(--accent-danger-bg)',
      },
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        serif: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        editorial: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        none: 'none',
        modal: 'none',
      },
      maxWidth: {
        'editorial': '1200px',
      },
      animation: {
        'fade-in': 'fadeIn 0.16s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
