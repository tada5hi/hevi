/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import process from 'node:process';
import type { HelmChartManagerPushOptions, HelmChartManagerPushOptionsNormalized } from '../../types';

export function normalizeHelmChartsPushOptions(
    input: HelmChartManagerPushOptions,
) : HelmChartManagerPushOptionsNormalized {
    const password = input.password || process.env.HEVI_REGISTRY_PASSWORD;

    if (!password) {
        throw new Error('A registry password is required, either as option or via HEVI_REGISTRY_PASSWORD.');
    }

    return {
        host: input.host,
        username: input.username,
        password,
        skipExisting: input.skipExisting ?? false,
    };
}
