import React from 'react';
import { ThemeContext } from '../../Contexts/ThemeContext/ThemeContext';
import { Theme } from '../../Models/Theme';

/**
 * Custom hook to access the theme context.
 * @returns The theme context.
 */
export const useTheme = (): Theme => {
    const theme = React.useContext(ThemeContext);
    return theme;
};
