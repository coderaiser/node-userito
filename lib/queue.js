const noop = () => {};

export const createQueue = () => {
    const tails = new Map();
    
    return (key, task) => {
        const previous = tails.get(key) || Promise.resolve();
        const result = previous.then(task);
        
        tails.set(key, result.catch(noop));
        
        return result;
    };
};
