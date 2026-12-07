-- Solo desarrollo: `prisma migrate dev` necesita crear una "shadow database".
GRANT ALL PRIVILEGES ON *.* TO 'atlas'@'%';
FLUSH PRIVILEGES;
