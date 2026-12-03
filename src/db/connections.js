
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';

const client = createClient({
    url: 'file:./night-city-2045.db'
});

export const db = drizzle(client);
