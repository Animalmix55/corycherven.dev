import { StyleObject, useStyletron } from 'styletron-react';

export type CssFn = (style: StyleObject) => string;

export const useCssFn = (): CssFn => {
    const [css] = useStyletron();
    return css;
};
