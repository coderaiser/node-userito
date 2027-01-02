import process from 'node:process';
import {
    chmod,
    realpath,
    rename,
    rm,
    stat,
} from 'node:fs/promises';
import writejson from 'writejson';
import {tryToCatch} from 'try-to-catch';

export const writeAtomic = async (name, data, overrides = {}) => {
    const {write = writejson} = overrides;
    const [, target = name] = await tryToCatch(realpath, name);
    const [, stats] = await tryToCatch(stat, target);
    const temporary = `${target}.${process.pid}.tmp`;
    
    const save = async () => {
        await write(temporary, data);
        
        if (stats)
            await chmod(temporary, stats.mode);
        
        await rename(temporary, target);
    };
    
    const [error] = await tryToCatch(save);
    
    if (!error)
        return;
    
    await rm(temporary, {
        force: true,
    });
    
    throw error;
};
