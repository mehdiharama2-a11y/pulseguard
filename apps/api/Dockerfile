FROM node:22-alpine AS build
WORKDIR /workspace
COPY package*.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/dashboard/package.json apps/dashboard/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm install
COPY apps/api apps/api
RUN npm run build -w @pulseguard/api
FROM node:22-alpine
WORKDIR /app
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/apps/api/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
