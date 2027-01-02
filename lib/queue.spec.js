import {setTimeout as sleep} from 'node:timers/promises';
import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createQueue} from './queue.js';

test('userito: queue: returns result', async (t) => {
    const queue = createQueue();
    const result = await queue(
        'a',
        stub().resolves('hello'),
    );
    
    t.equal(result, 'hello');
    t.end();
});

test('userito: queue: same key: one after another', async (t) => {
    const queue = createQueue();
    const result = [];
    
    await Promise.all([
        queue('a', async () => {
            await sleep(10);
            result.push(1);
        }),
        queue('a', () => {
            result.push(2);
        }),
    ]);
    const expected = [1, 2];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: queue: other key does not wait', async (t) => {
    const queue = createQueue();
    const result = [];
    
    await Promise.all([
        queue('a', async () => {
            await sleep(10);
            result.push(1);
        }),
        queue('b', () => {
            result.push(2);
        }),
    ]);
    const expected = [2, 1];
    
    t.deepEqual(result, expected);
    t.end();
});

test('userito: queue: rejects with error of task', async (t) => {
    const queue = createQueue();
    const task = stub().rejects(Error('boom'));
    
    const [error] = await tryToCatch(queue, 'a', task);
    
    t.equal(error.message, 'boom');
    t.end();
});

test('userito: queue: continues after error', async (t) => {
    const queue = createQueue();
    const task = stub().rejects(Error('boom'));
    
    const [, result] = await Promise.allSettled([
        queue('a', task),
        queue(
            'a',
            stub().resolves('next'),
        ),
    ]);
    
    t.equal(result.value, 'next');
    t.end();
});
