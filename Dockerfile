FROM node:20-alpine

WORKDIR /app

# Install dependencies first for better layer caching.
COPY package*.json ./
COPY prisma ./prisma
RUN npm install

# Copy the rest of the app.
COPY . .

# Generate Prisma client for the current schema.
RUN npm run postinstall

EXPOSE 3000

CMD ["npm", "run", "dev"]
