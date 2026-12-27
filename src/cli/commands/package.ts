/*
 * Copyright (c) 2025.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { defineCommand } from 'citty';
import consola from 'consola';
import process from 'node:process';
import { HelmChartManager } from '../../helm';
import { extractErrorMessage } from '../../utils';

export function defineCLIPackageCommand() {
    return defineCommand({
        meta: {
            name: 'package',
            description: 'Package helm charts to .hevi/packages',
        },
        args: {
            directory: {
                type: 'positional',
                default: '.',
                description: 'Relative directory path (default: .)',
            },
            include: {
                type: 'string',
                description: 'Comma separated globs of the chart directories to process, relative to the directory.',
            },
            exclude: {
                type: 'string',
                description: 'Comma separated globs of the chart directories to leave out, relative to the directory.',
            },
        },
        async setup(ctx) {
            const manager = new HelmChartManager();

            await manager.loadMany(ctx.args.directory, {
                include: ctx.args.include,
                exclude: ctx.args.exclude,
            });

            try {
                const charts = await manager.packageCharts();

                for (const chart of charts) {
                    consola.success(`packaged chart ${chart.data.name} (${chart.pathRelativePosix})`);
                }

                process.exit(0);
            } catch (e) {
                consola.error(extractErrorMessage(e));
                process.exit(1);
            }
        },
    });
}
