import {mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test, stub} from 'supertape';
import {tryCatch} from 'try-catch';
import {tryToCatch} from 'try-to-catch';
import {_createFile, createFile, File} from './file.js';

const schema = {
    username: 'string',
    password: 'string',
};

test('userito: file: _createFile: ENOENT creates file', (t) => {
    const error = Error('x');
    
    error.code = 'ENOENT';
    const filePath = '/hello.json';
    
    const read = stub().throws(error);
    const write = stub();
    
    _createFile(filePath, {
        read,
        write,
    });
    
    const args = [
        filePath,
        [],
    ];
    
    t.calledWith(write, args);
    t.end();
});

test('userito: file: _createFile: file exists, no error', (t) => {
    const filePath = '/hello.json';
    
    const read = stub().returns({});
    const write = stub();
    
    _createFile(filePath, {
        read,
        write,
    });
    
    t.notCalled(write);
    t.end();
});

test('userito: file: _createFile: ENOENT write fails', (t) => {
    const error = Error('write failed');
    const filePath = '/hello.json';
    const enoent = Error('not found');
    
    enoent.code = 'ENOENT';
    const read = stub().throws(enoent);
    const write = stub().throws(error);
    
    const [caught] = tryCatch(_createFile, filePath, {
        read,
        write,
    });
    
    t.equal(caught.message, 'write failed');
    t.end();
});

test('userito: file: _createFile: non-ENOENT error does not write', (t) => {
    const filePath = '/hello.json';
    const read = stub().throws(Error('permission denied'));
    const write = stub();
    
    _createFile(filePath, {
        read,
        write,
    });
    
    t.notCalled(write);
    t.end();
});

test('userito: file: createFile: uses custom path', (t) => {
    const read = stub().returns([]);
    const write = stub();
    
    const file = createFile('/custom/path.json', schema, {
        read,
        write,
    });
    
    t.equal(file._path, '/custom/path.json');
    t.end();
});

test('userito: file: createFile: uses untildified path', (t) => {
    const read = stub().returns([]);
    const write = stub();
    
    const file = createFile('~/mydir/users.json', schema, {
        read,
        write,
    });
    
    const result = file._path.endsWith('/mydir/users.json');
    
    t.ok(result);
    t.end();
});

test('userito: file: createFile: uses default path when no path given', (t) => {
    const read = stub().returns([]);
    const write = stub();
    
    const file = createFile(null, schema, {
        read,
        write,
    });
    
    const result = file._path.endsWith('.userito.json');
    
    t.ok(result);
    t.end();
});

test('userito: file: createFile: returns File instance', (t) => {
    const read = stub().returns([]);
    const write = stub();
    
    const file = createFile('/custom.json', schema, {
        read,
        write,
    });
    
    t.ok(file instanceof File);
    t.end();
});

test('userito: file: createFile: passes overrides to _createFile', (t) => {
    const read = stub().returns([]);
    const write = stub();
    
    const file = createFile('/custom.json', schema, {
        read,
        write,
    });
    
    t.ok(file, 'should not throw');
    t.end();
});

test('userito: file: all: returns users array', async (t) => {
    const read = stub().returns([{
        username: 'hello',
    }]);
    
    const file = new File('/custom.json', schema);
    
    const result = await file.all({
        read,
    });
    
    const expected = [{
        username: 'hello',
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: all: calls read with path', async (t) => {
    const read = stub().returns([]);
    const file = new File('/custom.json', schema);
    
    await file.all({
        read,
    });
    
    t.calledWith(read, ['/custom.json']);
    t.end();
});

test('userito: file: get: finds user by username', async (t) => {
    const users = [{
        username: 'hello',
    }, {
        username: 'world',
    }];
    
    const read = stub().returns(users);
    const file = new File('/custom.json', schema);
    
    const result = await file.get('hello', {
        read,
    });
    
    const expected = {
        username: 'hello',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: get: returns undefined when not found', async (t) => {
    const users = [{
        username: 'hello',
    }];
    
    const read = stub().returns(users);
    const file = new File('/custom.json', schema);
    
    const result = await file.get('notfound', {
        read,
    });
    
    t.notOk(result);
    t.end();
});

test('userito: file: get: skips null items', async (t) => {
    const users = [null, {
        username: 'hello',
    }];
    
    const read = stub().returns(users);
    const file = new File('/custom.json', schema);
    
    const result = await file.get('hello', {
        read,
    });
    
    const expected = {
        username: 'hello',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: create: adds new user', async (t) => {
    const read = stub().returns([]);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.create({username: 'hello', password: '123'}, {
        read,
        write,
    });
    
    t.notOk(result);
    t.end();
});

test('userito: file: create: calls write with new user', async (t) => {
    const read = stub().returns([]);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    await file.create({username: 'hello', password: '123'}, {
        read,
        write,
    });
    const args = ['/custom.json', [{
        username: 'hello',
        password: '123',
    }]];
    
    t.calledWith(write, args);
    t.end();
});

test('userito: file: create: returns existing user', async (t) => {
    const existing = [{
        username: 'hello',
        password: '123',
    }];
    
    const read = stub().returns(existing);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.create({username: 'hello', password: '456'}, {
        read,
        write,
    });
    
    const expected = {
        username: 'hello',
        password: '123',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: create: skips null items', async (t) => {
    const existing = [null, {
        username: 'hello',
        password: '123',
    }];
    
    const read = stub().returns(existing);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.create({username: 'hello', password: '456'}, {
        read,
        write,
    });
    
    const expected = {
        username: 'hello',
        password: '123',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: update: returns updated user', async (t) => {
    const users = [{
        username: 'hello',
        password: '123',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.update('hello', {password: '456'}, {
        read,
        write,
    });
    
    const expected = {
        username: 'hello',
        password: '456',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: update: calls write with updated data', async (t) => {
    const users = [{
        username: 'hello',
        password: '123',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    await file.update('hello', {password: '456'}, {
        read,
        write,
    });
    const args = ['/custom.json', [{
        username: 'hello',
        password: '456',
    }]];
    
    t.calledWith(write, args);
    t.end();
});

test('userito: file: update: throws when user not found', async (t) => {
    const users = [{
        username: 'hello',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const boundUpdate = file.update.bind(file);
    const [error] = await tryToCatch(boundUpdate, 'notfound', {password: '456'}, {
        read,
        write,
    });
    
    t.match(error.message, 'username "notfound" not found');
    t.end();
});

test('userito: file: remove: removes existing user', async (t) => {
    const users = [{
        username: 'hello',
    }, {
        username: 'world',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.remove('hello', {
        read,
        write,
    });
    
    const expected = {
        username: 'hello',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: remove: calls write with null', async (t) => {
    const users = [{
        username: 'hello',
    }, {
        username: 'world',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    await file.remove('hello', {
        read,
        write,
    });
    const args = ['/custom.json', [null, {
        username: 'world',
    }]];
    
    t.calledWith(write, args);
    t.end();
});

test('userito: file: remove: handles null items', async (t) => {
    const users = [null, {
        username: 'hello',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.remove('hello', {
        read,
        write,
    });
    
    const expected = {
        username: 'hello',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: remove: returns undefined when not found', async (t) => {
    const users = [{
        username: 'hello',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.remove('notfound', {
        read,
        write,
    });
    
    t.notOk(result);
    t.end();
});

test('userito: file: update: after removed user', async (t) => {
    const read = stub().returns([null, {
        username: 'world',
        password: '123',
    }]);
    
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const result = await file.update('world', {password: '456'}, {
        read,
        write,
    });
    
    const expected = {
        username: 'world',
        password: '456',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: update: removed user is not found', async (t) => {
    const read = stub().returns([null]);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    const boundUpdate = file.update.bind(file);
    const [error] = await tryToCatch(boundUpdate, 'hello', {password: '456'}, {
        read,
        write,
    });
    
    t.equal(error.message, 'username "hello" not found');
    t.end();
});

test('userito: file: create: after remove: same name', async (t) => {
    const users = [{
        username: 'hello',
        password: '123',
    }];
    
    const read = stub().returns(users);
    const write = stub();
    const file = new File('/custom.json', schema);
    
    await file.remove('hello', {
        read,
        write,
    });
    await file.create({username: 'hello', password: '456'}, {
        read,
        write,
    });
    
    const result = await file.get('hello', {
        read,
    });
    
    const expected = {
        username: 'hello',
        password: '456',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: update: parallel updates are both saved', async (t) => {
    const name = path.join(await mkdtemp(path.join(tmpdir(), 'userito-')), 'users.json');
    
    await writeFile(name, JSON.stringify([{
        username: 'a',
        password: '1',
    }, {
        username: 'b',
        password: '1',
    }]));
    
    await Promise.all([
        new File(name, schema).update('a', {
            password: '2',
        }),
        new File(name, schema).update('b', {
            password: '3',
        }),
    ]);
    
    const result = JSON.parse(await readFile(name, 'utf8'));
    
    const expected = [{
        username: 'a',
        password: '2',
    }, {
        username: 'b',
        password: '3',
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: file: create: parallel creates of one name add one user', async (t) => {
    const name = path.join(await mkdtemp(path.join(tmpdir(), 'userito-')), 'users.json');
    
    await writeFile(name, '[]');
    
    const file = new File(name, schema);
    
    await Promise.all([
        file.create({
            username: 'a',
            password: '1',
        }),
        file.create({
            username: 'a',
            password: '2',
        }),
    ]);
    
    const result = JSON.parse(await readFile(name, 'utf8'));
    
    t.equal(result.length, 1);
    t.end();
});

test('userito: file: remove: parallel removes are both saved', async (t) => {
    const name = path.join(await mkdtemp(path.join(tmpdir(), 'userito-')), 'users.json');
    
    await writeFile(name, JSON.stringify([{
        username: 'a',
    }, {
        username: 'b',
    }]));
    
    const file = new File(name, schema);
    
    await Promise.all([
        file.remove('a'),
        file.remove('b'),
    ]);
    
    const result = JSON.parse(await readFile(name, 'utf8'));
    const expected = [null, null];
    
    t.deepEqual(result, expected);
    t.end();
});
