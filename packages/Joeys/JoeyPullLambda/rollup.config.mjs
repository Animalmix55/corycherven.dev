import typescript from 'rollup-plugin-typescript2';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import json from '@rollup/plugin-json';
import commonjs from '@rollup/plugin-commonjs';

/** @type {import('rollup').RollupOptions[]} */
const config = [
    {
        input: 'src/Entrypoints/Puller.ts',
        output: {
            dir: 'dist/puller',
            format: 'cjs',
            sourcemap: true
        },
        plugins: [
            nodeResolve({ preferBuiltins: true, browser: false }),
            json(),
            typescript(),
            commonjs({ sourceMap: true })
        ]
    },
    {
        input: 'src/Entrypoints/Fetcher.ts',
        output: {
            dir: 'dist/fetcher',
            format: 'cjs',
            sourcemap: true
        },
        plugins: [
            nodeResolve({ preferBuiltins: true, browser: false }),
            json(),
            typescript(),
            commonjs({ sourceMap: true })
        ]
    }
];

export default config;
