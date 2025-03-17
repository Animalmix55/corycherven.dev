import { BehaviorSubject } from 'rxjs';
import { Client } from 'styletron-engine-atomic';
import { ThemeConfiguration } from '../Models/ThemeConfiguration';
import { LightTheme } from '../Contexts/ThemeContext/ThemeContext';

/**
 * The theme configuration subject.
 */
export const ThemeConfigurationSubject =
    new BehaviorSubject<ThemeConfiguration>({
        theme: LightTheme,
        engine: new Client({ prefix: 'st_' })
    });

/**
 * The theme configuration observable.
 */
export const ThemeConfiguration$ = ThemeConfigurationSubject.asObservable();
