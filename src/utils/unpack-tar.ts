/*
 * Copyright (c) 2025.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import fs from 'node:fs';
import type { Readable } from 'node:stream';
import { extract } from 'tar';

type Options = {
    filter?: (name: string) => boolean,
    name?: (name: string) => string,
};
export async function unpackTar(
    stream: Readable,
    directory: string,
    options: Options = {},
) {
    await fs.promises.mkdir(directory, { recursive: true });

    await extract({
        input: stream,
        cwd: directory,
        strict: true,
        filter: options.filter,
        onEntry: (entry) => {
            if (options.name) {
                entry.path = options.name(entry.path);
            }
        },
    });
}
