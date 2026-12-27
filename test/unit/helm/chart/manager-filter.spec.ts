/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';
import type { HelmChartsLoadOptions } from '../../../../src';
import { HelmChartManager } from '../../../../src';

const FIXTURE_DIRECTORY = path.join(process.cwd(), 'test', 'data', 'charts');

describe('helm > chart > manager > filter', () => {
    let directory : string;

    beforeEach(async () => {
        directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'hevi-test-'));

        await fs.promises.cp(FIXTURE_DIRECTORY, directory, { recursive: true });

        for (const name of ['legacy', 'legacy/nested', 'legacy/nested/deep']) {
            const chartDirectory = path.join(directory, name);

            await fs.promises.mkdir(chartDirectory, { recursive: true });
            await fs.promises.writeFile(
                path.join(chartDirectory, 'Chart.yaml'),
                `apiVersion: v2\nname: ${path.basename(name)}\nversion: 0.1.0\n`,
            );
        }
    });

    afterEach(async () => {
        await fs.promises.rm(directory, { recursive: true, force: true });
    });

    async function namesFor(options?: HelmChartsLoadOptions) : Promise<string[]> {
        const manager = new HelmChartManager();

        await manager.loadMany(directory, options);

        const charts = await manager.versionizeCharts({ dryRun: true });

        return charts.map((chart) => chart.data.name).sort();
    }

    it('should load every chart without filters', async () => {
        expect(await namesFor()).toEqual(['bar', 'deep', 'foo', 'legacy', 'nested']);
    });

    it('should load nothing for an empty include array', async () => {
        expect(await namesFor({ include: [] })).toEqual([]);
    });

    it('should match a plain path against that directory only', async () => {
        expect(await namesFor({ include: 'legacy' })).toEqual(['legacy']);
        expect(await namesFor({ include: './legacy/' })).toEqual(['legacy']);
    });

    it('should match direct children with a single star', async () => {
        expect(await namesFor({ include: 'legacy/*' })).toEqual(['nested']);
    });

    it('should match a directory and everything below with a double star', async () => {
        expect(await namesFor({ include: 'legacy/**' })).toEqual(['deep', 'legacy', 'nested']);
        expect(await namesFor({ exclude: 'legacy/**' })).toEqual(['bar', 'foo']);
    });

    it('should let exclude win over include', async () => {
        expect(await namesFor({ include: ['foo', 'legacy/**'], exclude: 'legacy/nested' }))
            .toEqual(['deep', 'foo', 'legacy']);
    });

    it('should not parse excluded charts', async () => {
        await fs.promises.writeFile(path.join(directory, 'legacy', 'Chart.yaml'), 'name: {{ .Values.name }}: [');

        expect(await namesFor({ exclude: 'legacy/**' })).toEqual(['bar', 'foo']);
    });

    it('should leave an excluded dependency and the reference to it untouched', async () => {
        const manager = new HelmChartManager();
        const excludedPath = path.join(directory, 'bar', 'Chart.yaml');
        const excludedBefore = await fs.promises.readFile(excludedPath, 'utf8');

        await manager.loadMany(directory, { include: 'foo' });

        const charts = await manager.versionizeCharts();

        expect(charts).toHaveLength(1);
        expect(charts[0]?.data.version).toEqual('0.1.1');
        expect(charts[0]?.data.dependencies?.[0]?.version).toEqual('0.1.0');
        expect(await fs.promises.readFile(excludedPath, 'utf8')).toEqual(excludedBefore);
    });
});
