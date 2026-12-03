import { defineConfig } from 'drizzle-kit'; 

export default defineConfig({
    schema: './src/db/schema.js',
    dialect: 'sqlite',
    dbCredentials: {
        url:'file:./night-city-2045.db',
    },
});