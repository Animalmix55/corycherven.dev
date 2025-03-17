import React from 'react';
import { ThemeConfiguration } from '../../Models/ThemeConfiguration';
import { ThemeConfigurationSubject } from '../../Observables/ThemeConfiguration';

/**
 * Custom hook to access the theme configuration via observables (cross-spa communication).
 * The output of this should be used to instantiate the ThemeProvider.
 */
export const useThemeConfiguration = (): ThemeConfiguration => {
    const [value, _setValue] = React.useState<ThemeConfiguration>(
        ThemeConfigurationSubject.getValue()
    );

    React.useEffect(() => {
        const subscription = ThemeConfigurationSubject.subscribe((newValue) => {
            _setValue(newValue);
        });

        return (): void => {
            subscription.unsubscribe();
        };
    }, []);

    return value;
};
