import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import image from '@rollup/plugin-image';
import postcss from 'rollup-plugin-postcss';
import postcssUrl from 'postcss-url';
import nodePolyfills from 'rollup-plugin-polyfill-node';
import replace from '@rollup/plugin-replace';
import serve from 'rollup-plugin-serve';
import peerDepsExternal from 'rollup-plugin-peer-deps-external';
import svgr from '@svgr/rollup';

const isDev = process.env.NODE_ENV === 'development';
const isServed = process.env.SERVE === 'true';

/**
 * Plugins used by System and esm builds
 * @type {import('rollup').RollupOptions['plugins']}
 */
const sharedPlugins = [
    resolve({
        browser: true
    }),
    peerDepsExternal(),
    commonjs(),
    image({
        // svg
        exclude: ['**/*.svg']
    }),
    postcss({
        plugins: [
            postcssUrl({
                url: 'inline'
            })
        ]
    }),
    nodePolyfills({
        include: [/.yarn\/cache/, /node_modules/]
    }),
    replace({
        'process.env.NODE_ENV': isDev
            ? JSON.stringify('development')
            : JSON.stringify('production'),
        'process.version': JSON.stringify(process.version),
        preventAssignment: true
    }),
    svgr(),

    // minify
    ...(isDev ? [] : [terser()])
];

/** @type {import('rollup').RollupOptionsFunction} */
const optionsFn = () => [
    // system build
    {
        input: 'src/index.ts',
        output: {
            dir: 'dist/system',
            format: 'system',
            sourcemap: true
        },
        external: ['react', 'react-dom', /^@cory/],
        plugins: [
            typescript({
                outDir: 'dist/system',
                declaration: false // no declaration files for system build
            }),

            ...sharedPlugins,

            // serve and livereload
            ...(isServed
                ? [
                      serve({
                          contentBase: 'dist',
                          port: 5001,
                          historyApiFallback: '/index.js',
                          headers: {
                              'Access-Control-Allow-Origin': '*'
                          }
                      })
                  ]
                : [])
        ]
    },
    // esm build
    {
        input: 'src/index.ts',
        output: {
            dir: 'dist/esm',
            format: 'esm',
            sourcemap: true
        },
        external: ['react', 'react-dom', /^@cory/],
        plugins: [
            typescript({
                outDir: 'dist/esm',
                declaration: true
            }),

            ...sharedPlugins
        ]
    }
];

export default optionsFn;
