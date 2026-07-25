# Full-deps image (not standalone) so `npm run db:push` works inside the
# container — keeps schema migration one command for contributors.
FROM node:22-alpine
WORKDIR /app

# better-sqlite3 has no musl prebuilds — node-gyp needs a toolchain.
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
