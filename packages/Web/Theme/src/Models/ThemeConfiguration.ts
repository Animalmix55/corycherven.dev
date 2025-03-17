import type { StandardEngine } from 'styletron-standard';
import type { Theme } from './Theme';

export interface ThemeConfiguration {
    /**
     * The theme to use.
     */
    theme: Theme;
    /**
     * The styletron engine to use for styling.
     */
    engine: StandardEngine;
}
