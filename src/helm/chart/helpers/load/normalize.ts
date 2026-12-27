/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { HelmChartsLoadOptions, HelmChartsLoadOptionsNormalized } from './types';

/**
 * Split by line break and by comma, unless the comma is part of a (nested)
 * brace set, e.g. {a,b-{c,d}}.
 *
 * @param input
 */
function splitPatterns(input: string) : string[] {
    const output : string[] = [];
    let current = '';
    let depth = 0;

    for (const char of input) {
        if (char === '\n' || (char === ',' && depth === 0)) {
            output.push(current);
            current = '';
            depth = 0;

            continue;
        }

        if (char === '{') {
            depth++;
        } else if (char === '}') {
            depth = Math.max(0, depth - 1);
        }

        current += char;
    }

    output.push(current);

    return output;
}

function normalizePatterns(input: string | string[] = []) : string[] {
    const patterns = Array.isArray(input) ? input : splitPatterns(input);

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
