/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Backgrounds
        'bg-darkest': '#0f0f1a',
        'bg-dark': '#1a1a2e',
        'bg-medium': '#16213e',
        'bg-light': '#1f1f2e',
        'bg-card': '#1f4068',
        // Text
        'text-primary': '#e2e8f0',
        'text-secondary': '#a0aec0',
        'text-muted': '#4a5568',
        'text-accent': '#ffd43b',
        // Brand
        'brand-primary': '#667eea',
        'brand-secondary': '#764ba2',
        // Semantic
        'success': '#38a169',
        'success-dark': '#2f855a',
        'warning': '#ed8936',
        'warning-dark': '#dd6b20',
        'danger': '#e53e3e',
        'danger-dark': '#c53030',
        'info': '#38b2ac',
        'info-dark': '#319795',
        // Borders
        'border-light': 'rgba(255, 255, 255, 0.1)',
        'border-medium': '#2d3748',
        'border-strong': '#3d3d5c',
        // Surfaces
        'surface': '#1a1a2e',
        'surface-elevated': '#16213e',
        // Button backgrounds
        'btn-secondary': '#2d2d44',
        'btn-secondary-hover': '#3d3d5c',
        // Legacy support
        primary: {
          100: '#dbeafe',
          500: '#667eea',
          700: '#5a67d8',
          900: '#4c51bf',
        },
        muted: {
          100: '#f3f4f6',
          700: '#374151',
        },
        tertiary: '#718096',
        divider: 'rgba(255, 255, 255, 0.1)',
        'on-primary': '#ffffff',
      },
      fontFamily: {
        sans: ['Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
      },
      boxShadow: {
        'glow-primary': '0 0 20px rgba(102, 126, 234, 0.3)',
        'glow-success': '0 0 20px rgba(56, 161, 105, 0.3)',
        'glow-danger': '0 0 20px rgba(229, 62, 62, 0.3)',
      },
    },
  },
  plugins: [],
}
