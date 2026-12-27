/*
 * Copyright (c) 2025.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';
import {
    normalizeHelmChartsLoadOptions,
    normalizeHelmChartsPushOptions,
    normalizeHelmChartsReleaseOptions,
    normalizeHelmChartsVersionOptions,
} from '../../../../src';

const ENV_KEYS = [
    'GITHUB_TOKEN',
    'GH_TOKEN',
    'GITHUB_REF',
    'GITHUB_REPOSITORY',
    'GITHUB_SHA',
] as const;

describe('helm > chart > helpers > version', () => {
    it('should apply defaults', () => {
        expect(normalizeHelmChartsVersionOptions()).toEqual({
            dryRun: false,
            version: undefined,
        });
    });

    it('should keep provided values', () => {
        expect(normalizeHelmChartsVersionOptions({ dryRun: true, version: '1.2.3' })).toEqual({
            dryRun: true,
            version: '1.2.3',
        });
    });
});

describe('helm > chart > helpers > release', () => {
    const env : Record<string, string | undefined> = {};

    beforeEach(() => {
        for (const key of ENV_KEYS) {
            env[key] = process.env[key];
            delete process.env[key];
        }
    });

    afterEach(() => {
        for (const key of ENV_KEYS) {
            const value = env[key];

            if (typeof value === 'undefined') {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }
    });

    it('should default the branch to gh-pages', () => {
        expect(normalizeHelmChartsReleaseOptions()).toEqual({
            owner: undefined,
            repo: undefined,
            branch: 'gh-pages',
            commit: undefined,
            token: undefined,
            generateReleaseNotes: false,
        });
    });

    it('should keep provided values', () => {
        expect(normalizeHelmChartsReleaseOptions({
            owner: 'tada5hi',
            repo: 'hevi',
            branch: 'pages',
            token: 'secret',
        })).toEqual({
            owner: 'tada5hi',
            repo: 'hevi',
            branch: 'pages',
            commit: undefined,
            token: 'secret',
            generateReleaseNotes: false,
        });
    });

    it('should read the token from the environment', () => {
        process.env.GITHUB_TOKEN = 'from-github-token';
        process.env.GITHUB_REPOSITORY = 'tada5hi/hevi';

        expect(normalizeHelmChartsReleaseOptions()).toEqual({
            owner: 'tada5hi',
            repo: 'hevi',
            branch: 'gh-pages',
            commit: undefined,
            token: 'from-github-token',
            generateReleaseNotes: false,
        });
    });

    it('should prefer the github token over the gh token', () => {
        process.env.GITHUB_TOKEN = 'from-github-token';
        process.env.GH_TOKEN = 'from-gh-token';
        process.env.GITHUB_REPOSITORY = 'tada5hi/hevi';

        expect(normalizeHelmChartsReleaseOptions().token).toEqual('from-github-token');
    });

    it('should pass through generateReleaseNotes', () => {
        expect(normalizeHelmChartsReleaseOptions({ generateReleaseNotes: true }).generateReleaseNotes).toEqual(true);
    });

    it('should not override an explicit owner and repo', () => {
        process.env.GITHUB_TOKEN = 'from-github-token';
        process.env.GITHUB_REPOSITORY = 'tada5hi/hevi';

        expect(normalizeHelmChartsReleaseOptions({
            owner: 'other',
            repo: 'chart',
        })).toEqual({
            owner: 'other',
            repo: 'chart',
            branch: 'gh-pages',
            commit: undefined,
            token: 'from-github-token',
            generateReleaseNotes: false,
        });
    });

    it('should default the commit to the github sha', () => {
        process.env.GITHUB_SHA = 'abc123';

        expect(normalizeHelmChartsReleaseOptions().commit).toEqual('abc123');
    });

    it('should not override an explicit commit', () => {
        process.env.GITHUB_SHA = 'abc123';

        expect(normalizeHelmChartsReleaseOptions({ commit: 'def456' }).commit).toEqual('def456');
    });
});

describe('helm > chart > helpers > load', () => {
    it('should include everything by default', () => {
        expect(normalizeHelmChartsLoadOptions()).toEqual({ include: ['**'], exclude: [] });
    });

    it('should treat blank filters as absent', () => {
        expect(normalizeHelmChartsLoadOptions({ include: '', exclude: ' , ' })).toEqual({
            include: ['**'],
            exclude: [],
        });
    });

    it('should split strings by comma and line break', () => {
        expect(normalizeHelmChartsLoadOptions({ include: 'foo, apps/*', exclude: 'legacy/**\nbar\n' })).toEqual({
            include: ['foo', 'apps/*'],
            exclude: ['legacy/**', 'bar'],
        });
    });

    it('should not split inside of braces', () => {
        expect(normalizeHelmChartsLoadOptions({ exclude: 'legacy,apps/{a,b},{c,d}/**' }).exclude)
            .toEqual(['legacy', 'apps/{a,b}', '{c,d}/**']);
    });

    it('should not split inside of nested braces', () => {
        const input = 'apps/{api,worker-{blue,green}},legacy';
        const expected = ['apps/{api,worker-{blue,green}}', 'legacy'];

        expect(normalizeHelmChartsLoadOptions({ include: input, exclude: input })).toEqual({
            include: expected,
            exclude: expected,
        });
    });

    it('should keep an empty include array', () => {
        expect(normalizeHelmChartsLoadOptions({ include: [] }).include).toEqual([]);
    });

    it('should keep array entries verbatim', () => {
        expect(normalizeHelmChartsLoadOptions({ include: ['{foo,bar}'] }).include).toEqual(['{foo,bar}']);
    });
});

describe('helm > chart > helpers > push', () => {
    const input = { host: 'ghcr.io', username: 'user' };
    let password : string | undefined;

    beforeEach(() => {
        password = process.env.HEVI_REGISTRY_PASSWORD;
        delete process.env.HEVI_REGISTRY_PASSWORD;
    });

    afterEach(() => {
        if (typeof password === 'undefined') {
            delete process.env.HEVI_REGISTRY_PASSWORD;
        } else {
            process.env.HEVI_REGISTRY_PASSWORD = password;
        }
    });

    it('should fall back to the environment for the password', () => {
        process.env.HEVI_REGISTRY_PASSWORD = 'from-env';

        expect(normalizeHelmChartsPushOptions(input)).toEqual({
            ...input,
            password: 'from-env',
            skipExisting: false,
        });
    });

    it('should prefer an explicit password', () => {
        process.env.HEVI_REGISTRY_PASSWORD = 'from-env';

        expect(normalizeHelmChartsPushOptions({ ...input, password: 'explicit' }).password).toEqual('explicit');
    });

    it('should throw if there is no password', () => {
        expect(() => normalizeHelmChartsPushOptions(input)).toThrow('HEVI_REGISTRY_PASSWORD');
    });
});
