export default () => ({
  database: {
    type: 'postgres',
    ...(process.env.DATABASE_URL
      ? { url: process.env.DATABASE_URL }
      : {
          host: process.env.PGHOST || 'Postgres.railway.internal',
          port: parseInt(process.env.PGPORT || '5432', 10),
          username: process.env.PGUSER || 'postgres',
          password: process.env.PGPASSWORD,
          database: process.env.PGDATABASE || 'railway',
        }),
    ssl: {
      rejectUnauthorized: false,
    },
    autoLoadEntities: true,
    synchronize: true,
  },
});