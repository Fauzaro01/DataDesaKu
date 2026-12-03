# =============================================
# DataDesaKu - Multi-stage Docker Build
# =============================================

# Stage 1: Build dependencies & Tailwind CSS
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including devDependencies for build)
RUN npm ci

# Copy Prisma schema
COPY prisma ./prisma/

# Generate Prisma client
RUN npx prisma generate

# Copy source files
COPY . .

# Build Tailwind CSS for production
RUN npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify

# Stage 2: Production image
FROM node:18-alpine AS production

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy package files
COPY package*.json ./

# Install ONLY production dependencies
RUN npm ci --only=production

# Copy Prisma schema and generated client
COPY prisma ./prisma/
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Copy application code from builder
COPY --from=builder /app/index.js ./index.js
COPY --from=builder /app/config ./config
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/middleware ./middleware
COPY --from=builder /app/route ./route
COPY --from=builder /app/views ./views
COPY --from=builder /app/public ./public

# Create upload directory
RUN mkdir -p /app/public/img/upload && \
    chown -R node:node /app

# Use non-root user
USER node

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Environment defaults
ENV NODE_ENV=production
ENV PORT=3000

# Start application with dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "index.js"]
