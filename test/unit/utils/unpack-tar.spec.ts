/*
 * Copyright (c) 2025.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createSync } from 'tar';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';
import { unpackTar } from '../../../src/utils/unpack-tar';

describe('utils > unpack tar', () => {
    let directory : string;
    let source : string;
    let destination : string;
    const content = Buffer.alloc(256 * 1024, 'x');

    beforeEach(async () => {
        directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'hevi-tar-test-'));
        source = path.join(directory, 'source');
        destination = path.join(directory, 'destination');
        await fs.promises.mkdir(path.join(source, 'linux-amd64'), { recursive: true });
        await fs.promises.writeFile(path.join(source, 'linux-amd64', 'helm'), content);
        await fs.promises.writeFile(path.join(source, 'linux-amd64', 'README'), 'readme');
    });

    afterEach(async () => {
        await fs.promises.rm(directory, { recursive: true, force: true });
    });

    it('should extract nested files and finish writing before resolving', async () => {
        await unpackTar(Readable.from(createSync({ cwd: source }, ['linux-amd64'])), destination);

        expect(await fs.promises.readFile(path.join(destination, 'linux-amd64', 'helm'))).toEqual(content);
        expect(await fs.promises.readFile(path.join(destination, 'linux-amd64', 'README'), 'utf8')).toEqual('readme');
    });

    it('should filter original paths and flatten a gzip archive', async () => {
        const stream = Readable.from(createSync({ cwd: source, gzip: true }, ['linux-amd64']));

        await unpackTar(stream, destination, {
            filter: (name) => name === 'linux-amd64/helm',
            name: (name) => path.basename(name),
        });

        expect(await fs.promises.readdir(destination)).toEqual(['helm']);
        expect(await fs.promises.readFile(path.join(destination, 'helm'))).toEqual(content);
    });

    it('should propagate input errors', async () => {
        const error = new Error('download failed');
        const stream = new Readable({
            read() {
                this.destroy(error);
            },
        });

        await expect(unpackTar(stream, destination)).rejects.toThrow('download failed');
    });

    it('should propagate extraction errors', async () => {
        await fs.promises.mkdir(destination);
        await fs.promises.writeFile(path.join(destination, 'linux-amd64'), 'not a directory');

        await expect(unpackTar(
            Readable.from(createSync({ cwd: source }, ['linux-amd64/helm'])),
            destination,
        )).rejects.toThrow();
    });

    it('should reject a renamed path outside the extraction directory', async () => {
        await expect(unpackTar(
            Readable.from(createSync({ cwd: source }, ['linux-amd64/helm'])),
            destination,
            { name: () => '../escaped' },
        )).rejects.toThrow();
        await expect(fs.promises.access(path.join(directory, 'escaped'))).rejects.toThrow();
    });
});
