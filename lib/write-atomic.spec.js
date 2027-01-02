import {tmpdir} from 'node:os';
import path from 'node:path';
import {
    chmod,
    mkdtemp,
    readdir,
    readFile,
    stat,
    symlink,
    lstat,
    writeFile,
} from 'node:fs/promises';
import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {writeAtomic} from './write-atomic.js';

const createDir = async () => await mkdtemp(path.join(tmpdir(), 'userito-'));

const readJson = async (name) => JSON.parse(await readFile(name, 'utf8'));

test('userito: write-atomic: writes data', async (t) => {
    const name = path.join(await createDir(), 'users.json');
    
    await writeFile(name, '[]');
    await writeAtomic(name, [1]);
    
    const result = await readJson(name);
    const expected = [1];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: write-atomic: creates file', async (t) => {
    const name = path.join(await createDir(), 'users.json');
    
    await writeAtomic(name, [1]);
    
    const result = await readJson(name);
    const expected = [1];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: write-atomic: leaves no temporary file', async (t) => {
    const dir = await createDir();
    
    await writeAtomic(path.join(dir, 'users.json'), []);
    const result = await readdir(dir);
    const expected = ['users.json'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: write-atomic: keeps mode', async (t) => {
    const name = path.join(await createDir(), 'users.json');
    
    await writeFile(name, '[]');
    await chmod(name, 0o600);
    await writeAtomic(name, []);
    
    const {mode} = await stat(name);
    const result = mode & 0o777;
    const expected = 0o600;
    
    t.equal(result, expected);
    t.end();
});

test('userito: write-atomic: keeps symlink', async (t) => {
    const dir = await createDir();
    const target = path.join(dir, 'target.json');
    const link = path.join(dir, 'users.json');
    
    await writeFile(target, '[]');
    await symlink(target, link);
    await writeAtomic(link, [1]);
    
    const stats = await lstat(link);
    const result = [
        stats.isSymbolicLink(),
        await readJson(target),
    ];
    
    const expected = [true, [1]];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: write-atomic: failed write keeps old data', async (t) => {
    const name = path.join(await createDir(), 'users.json');
    const write = stub().rejects(Error('disk is full'));
    
    await writeFile(name, '[1]');
    await tryToCatch(writeAtomic, name, [2], {
        write,
    });
    
    const result = await readJson(name);
    const expected = [1];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: write-atomic: failed write: removes temporary file', async (t) => {
    const dir = await createDir();
    const write = async (name) => {
        await writeFile(name, '[');
        throw Error('disk is full');
    };
    
    const [error] = await tryToCatch(writeAtomic, path.join(dir, 'users.json'), [], {
        write,
    });
    
    const result = [error.message, await readdir(dir)];
    
    const expected = [
        'disk is full',
        [],
    ];
    
    t.deepEqual(result, expected);
    t.end();
});
