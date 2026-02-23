FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

RUN npm uninstall typescript ts-node @types/node @types/node-cron @types/pg

CMD ["npm", "start"]
