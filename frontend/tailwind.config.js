/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './index.html',
        './src/**/*.{js,ts,jsx,tsx}',
    ],
    // important: '#root' makes every Tailwind utility class scoped under #root,
    // giving them higher specificity than Ant Design's component styles.
    important: '#root',
    // Keep preflight OFF — Ant Design provides its own CSS normalisation.
    corePlugins: {
        preflight: false,
    },
    theme: {
        extend: {
            colors: {
                'tn-blue': '#003580',   // Government of Tamil Nadu official blue
                'tn-gold': '#b5881a',
                'tn-red': '#8b0000',
                'cmrg-primary': '#1a56db',
                'cmrg-accent': '#7c3aed',
            },
            fontFamily: {
                sans: ["'EB Garamond'", 'serif', 'system-ui'],
                garamond: ["'EB Garamond'", 'serif'],
            },
            boxShadow: {
                'sidebar': '4px 0 20px rgba(0, 0, 0, 0.15)',
                'header': '0 2px 12px rgba(0, 0, 0, 0.08)',
            },
            transitionDuration: {
                '200': '200ms',
            },
            keyframes: {
                fadeInUp: {
                    '0%': { opacity: '0', transform: 'translateY(20px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                }
            },
            animation: {
                'fade-in-up': 'fadeInUp 0.6s ease-out forwards',
            }
        },
    },
    plugins: [],
};
