/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F8F5', // Modern Academic Editorial clean canvas
        surface: '#EEF0EA', // Secondary neutral surface
        'surface-subtle': '#FFFFFF', // Clean white card surface
        ink: '#252A26', // Charcoal primary text
        'ink-muted': '#747B73', // Secondary text
        'ink-faint': '#9DA39B', // Muted label text
        editorial: {
          border: '#DDE1D8', // Subtle grey-green border
          accent: '#496653', // Deep forest green
          olive: '#8B967A', // Muted olive
          dark: '#1F2420',
          forest: '#496653',
          'forest-light': '#EEF3EE',
          'forest-border': '#C6D8C9',
          crimson: '#A43E32', // Academic shortage red
          'crimson-light': '#F8ECEB',
          'crimson-border': '#E8C5C1',
          amber: '#B87B28', // Warning amber
          'amber-light': '#F9F5EC',
          'amber-border': '#EBDCB9',
          slate: '#3B596A', // Informational slate
          'slate-light': '#EEF3F6',
          'slate-border': '#CADAE4',
        },
      },
      fontFamily: {
        serif: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '4px',
        sm: '2px',
        md: '6px',
        lg: '8px',
        xl: '12px',
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(37, 42, 38, 0.05)',
        card: '0 2px 4px rgba(37, 42, 38, 0.04)',
      },
    },
  },
  plugins: [],
};
