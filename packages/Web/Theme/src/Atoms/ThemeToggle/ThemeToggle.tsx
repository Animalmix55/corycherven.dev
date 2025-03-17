import React from 'react';
import Sun from '../../Assets/SVG/Sun.svg';
import Moon from '../../Assets/SVG/Moon.svg';
import CloudA from '../../Assets/SVG/Cloud a.svg';
import CloudB from '../../Assets/SVG/Cloud b.svg';
import CloudC from '../../Assets/SVG/Cloud c.svg';

export interface ThemeToggleProps {
    onToggle: () => void;
    isDarkMode: boolean;
}

export const ThemeToggle = (): React.ReactElement => {
    return <div>Hi</div>;
};
