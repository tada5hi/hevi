/*
 * Copyright (c) 2025.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { create } from 'tar';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';
import { unpackTar } from '../../../src/utils/unpack-tar';

describe('utils > unpack tar', () => {
    let directory: string;
    let source: string;
    let destination: string;
    const content = Buffer.alloc(128 * 1024, 'helm');

    beforeEach(async () => {
        directory = await fs.mkdtemp(path.join(os.tmpdir(), 'hevi-unpack-tar-'));
        source = path.join(directory, 'source');
        destination = path.join(directory, 'destination');
        await fs.mkdir(path.join(source, 'bin'), { recursive: true });
        await fs.writeFile(path.join(source, 'bin/helm'), content);
        await fs.writeFile(path.join(source, 'NOTICE'), 'license');
    });

    afterEach(async () => {
        await fs.rm(directory, { recursive: true, force: true });
    });

    it('should extract all files and finish writing before resolving', async () => {
        const archive = create({ cwd: source }, ['bin/helm', 'NOTICE']);

        await unpackTar(Readable.from(archive), destination);

        expect(await fs.readFile(path.join(destination, 'bin/helm'))).toEqual(content);
        expect(await fs.readFile(path.join(destination, 'NOTICE'), 'utf8')).toBe('license');
    });

    it('should filter and rename files from a gzip archive', async () => {
        const archive = create({ cwd: source, gzip: true }, ['bin/helm', 'NOTICE']);

        await unpackTar(Readable.from(archive), destination, {
            filter: (name) => name.endsWith('helm'),
            name: (name) => path.basename(name),
        });

        expect(await fs.readdir(destination)).toEqual(['helm']);
        expect(await fs.readFile(path.join(destination, 'helm'))).toEqual(content);
    });

    it('should reject when the input stream fails', async () => {
        const failure = new Error('download failed');
        const stream = Readable.from((async function* () {
            yield Buffer.alloc(1);

            throw failure;
        })());

        await expect(unpackTar(stream, destination)).rejects.toThrow('download failed');
    });

    it('should reject when an output file cannot be written', async () => {
        await fs.mkdir(path.join(destination, 'bin/helm'), { recursive: true });

        const archive = create({ cwd: source }, ['bin/helm']);

        await expect(unpackTar(Readable.from(archive), destination)).rejects.toThrow();
    });
});
