FROM node:21-alpine

# Install build dependencies for native modules (bcrypt)
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package*.json ./

# Install all dependencies and rebuild bcrypt for Alpine
RUN npm install && npm rebuild bcrypt --build-from-source

COPY . .

# Build TypeScript for production
RUN npm run build

ENV PORT=5000
EXPOSE 5000

# Default to dev, can be overridden in docker-compose
CMD ["npm", "run", "dev"]
