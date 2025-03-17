import type { RGB } from './RGB';

/**
 * The colors used in the theme.
 */
export interface ThemeColors {
    primary: RGB;
    secondary: RGB;
    background: RGB;
    text: RGB;
}

/**
 * The fonts used in the theme.
 */
export interface ThemeFonts {
    body: string;
    heading: string;
}

/**
 * The theme interface.
 */
export interface Theme {
    colors: ThemeColors;
    fonts: ThemeFonts;
}
