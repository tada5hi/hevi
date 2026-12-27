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

export function defineCLIVersionizeCommand() {
    return defineCommand({
        meta: {
            name: 'versionize',
            description: 'Versionize helm charts',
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
            dryRun: {
                type: 'boolean',
                description: 'Skip writing the changes to the file system.',
                default: false,
            },
            version: {
                type: 'string',
                description: 'Set specific version',
            },
        },
        async setup(ctx) {
            const manager = new HelmChartManager();

            await manager.loadMany(ctx.args.directory, {
                include: ctx.args.include,
                exclude: ctx.args.exclude,
            });

            try {
                const charts = await manager.versionizeCharts({
                    version: ctx.args.version,
                    dryRun: ctx.args.dryRun,
                });

                for (const chart of charts) {
                    consola.success(
                        `versionized chart ${chart.data.name} (${chart.directoryPathRelativePosix})`,
                        { version: chart.data.version, appVersion: chart.data.appVersion },
                    );
                }

                process.exit(0);
            } catch (e) {
                consola.warn(extractErrorMessage(e));
                process.exit(1);
            }
        },
    });
}
