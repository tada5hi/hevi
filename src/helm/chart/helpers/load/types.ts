/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export type HelmChartsLoadOptions = {
    /**
     * Glob patterns of the chart directories to load, relative to the scanned
     * directory. A string is split by comma and line break, array entries are
     * used verbatim. A blank string selects every chart, an empty array none.
     *
     * default: ['**']
     */
    include?: string | string[],

    /**
     * Glob patterns of the chart directories to leave out. Takes precedence
     * over include.
     *
     * default: []
     */
    exclude?: string | string[],
};

export type HelmChartsLoadOptionsNormalized = {
    /**
     * Glob patterns of the chart directories to load.
     */
    include: string[],

    /**
     * Glob patterns of the chart directories to leave out.
     */
    exclude: string[],
};
