FROM node:24.11-alpine

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./
COPY prisma.config.ts ./
COPY ./lib ./lib
COPY ./src ./src
COPY ./prisma ./prisma

RUN npm install

EXPOSE 3000
EXPOSE 5555

# Default command for dev
CMD ["npm", "run", "dev"]
