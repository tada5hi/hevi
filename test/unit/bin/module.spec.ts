/*
 * Copyright (c) 2025.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import {
    describe,
    expect,
    it,
} from 'vitest';
import { Binary } from '../../../src';

/**
 * A binary which is guaranteed to be resolvable via PATH, so the
 * download branch of Binary.execute() is never entered.
 */
class NodeBinary extends Binary {
    public downloadCalled = false;

    constructor() {
        super({ version: '0.0.0' }, '0.0.0');
    }

    async download() {
        this.downloadCalled = true;
    }

    get directory() {
        return path.join(os.tmpdir(), 'hevi-test-binary');
    }

    get name() {
        return process.platform === 'win32' ? 'node.exe' : 'node';
    }

    get path() {
        return path.join(this.directory, this.name);
    }
}

describe('binary > module', () => {
    it('should apply option defaults', () => {
        const bin = new NodeBinary();

        expect(bin.directory).toEqual(path.join(os.tmpdir(), 'hevi-test-binary'));
    });

    it('should execute a binary resolved via PATH', async () => {
        const bin = new NodeBinary();

        const output = await bin.execute(['--version']);

        expect(output.trim()).toEqual(process.version);
        expect(bin.downloadCalled).toBeFalsy();
    });

    it('should throw on a non zero exit code', async () => {
        const bin = new NodeBinary();

        await expect(bin.execute(['-e', 'process.stderr.write("boom"); process.exit(1);']))
            .rejects
            .toThrow('boom');
    });

    it('should write the input to stdin', async () => {
        const bin = new NodeBinary();

        const output = await bin.execute(['-e', 'process.stdin.pipe(process.stdout)'], { input: 'secret' });

        expect(output).toEqual('secret');
    });

    it('should extend the environment', async () => {
        const bin = new NodeBinary();

        const output = await bin.execute(
            ['-e', 'process.stdout.write(process.env.TEST_VALUE + String(!!process.env.PATH))'],
            { env: { TEST_VALUE: 'value-' } },
        );

        expect(output).toEqual('value-true');
    });

    it('should prefer provided variables over the defaults', async () => {
        const bin = new NodeBinary();
        const custom = path.join(os.tmpdir(), 'hevi-custom-path');

        const output = await bin.execute(
            ['-e', 'process.stdout.write(process.env.HELM_EXPERIMENTAL_OCI + process.env.PATH)'],
            { env: { HELM_EXPERIMENTAL_OCI: '0', PATH: `${custom}${path.delimiter}${process.env.PATH}` } },
        );

        expect(output.startsWith('0')).toBeTruthy();
        expect(output.split(path.delimiter)).toContain(custom);
    });

    it('should surface stderr when the process exits without reading stdin', async () => {
        const bin = new NodeBinary();

        // larger than any pipe buffer, so the write is guaranteed to hit a closed pipe
        const input = 'x'.repeat(4 * 1024 * 1024);

        await expect(bin.execute(['-e', 'process.stderr.write("boom"); process.exit(1);'], { input }))
            .rejects
            .toThrow('boom');
    });
});
