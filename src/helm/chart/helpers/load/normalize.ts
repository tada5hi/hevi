/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { HelmChartsLoadOptions, HelmChartsLoadOptionsNormalized } from './types';

// comma or line break, unless inside of a brace set, e.g. {a,b}
const PATTERN_SEPARATOR = /[,\n](?![^{]*\})/;

function normalizePatterns(input: string | string[] = []) : string[] {
    const patterns = Array.isArray(input) ? input : input.split(PATTERN_SEPARATOR);

    return patterns
        .map((pattern) => pattern.trim())
        .filter(Boolean);
}

export function normalizeHelmChartsLoadOptions(
    input: HelmChartsLoadOptions = {},
) : HelmChartsLoadOptionsNormalized {
    const include = normalizePatterns(input.include);

    return {
        // an empty array is a computed selection without a match, so it must not
        // widen to every chart
        include: include.length > 0 || Array.isArray(input.include) ? include : ['**'],
        exclude: normalizePatterns(input.exclude),
    };
}
