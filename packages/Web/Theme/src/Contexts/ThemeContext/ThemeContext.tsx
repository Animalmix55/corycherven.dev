import React from 'react';
import { Provider as StyletronProvider } from 'styletron-react';
import { RGB } from '../../Models/RGB';
import { Theme } from '../../Models/Theme';
import { ThemeConfiguration } from '../../Models/ThemeConfiguration';

export const LightTheme: Theme = {
    colors: {
        primary: new RGB(0, 112, 243),
        secondary: new RGB(28, 28, 30),
        background: new RGB(240, 240, 240),
        text: new RGB(51, 51, 51)
    },
    fonts: {
        body: 'Arial, sans-serif',
        heading: 'Georgia, serif'
    }
};

export const DarkTheme: Theme = {
    colors: {
        primary: new RGB(0, 112, 243),
        secondary: new RGB(44, 44, 46),
        background: new RGB(18, 18, 18),
        text: new RGB(255, 255, 255)
    },
    fonts: {
        body: 'Arial, sans-serif',
        heading: 'Georgia, serif'
    }
};

/**
 * The ThemeContext provides the theme to the application.
 */
export const ThemeContext = React.createContext<Theme>(LightTheme);

/**
 * The ThemeProviderProps interface defines the props for the ThemeProvider component.
 */
export interface ThemeProviderProps extends React.PropsWithChildren {
    configuration: ThemeConfiguration;
}

/**
 * The ThemeProvider component provides the theme to the application.
 * @param props The props for the ThemeProvider component.
 * @returns The ThemeProvider component.
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = (props) => {
    const { children, configuration } = props;
    const { theme } = configuration;

    return (
        <StyletronProvider value={configuration.engine}>
            <ThemeContext.Provider value={theme}>
                {children}
            </ThemeContext.Provider>
        </StyletronProvider>
    );
};
