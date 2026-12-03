# Database Migration Guide

## Overview
DataDesaKu uses Prisma Migrate for database schema management. This guide covers the migration workflow for development, staging, and production environments.

## Migration Commands

### Development
```bash
# Create and apply a new migration (interactive)
npm run db:migrate

# Apply pending migrations (non-interactive, for CI/CD)
npm run db:migrate:deploy

# Check migration status
npm run db:migrate:status

# Reset database (WARNING: destroys data)
npm run db:reset
```

### Production Deployment
```bash
# 1. Generate Prisma Client
npm run db:generate

# 2. Apply pending migrations
npm run db:migrate:deploy

# 3. Run seed if needed
npm run db:seed
```

## Migration Workflow

### Creating a New Migration
1. Modify `prisma/schema.prisma`
2. Run `npm run db:migrate`
3. Enter a descriptive migration name (e.g., `add_user_preferences`)
4. Review generated SQL in `prisma/migrations/<timestamp>_<name>/migration.sql`
5. Commit both schema and migration files

### Naming Convention
- Format: `<action>_<entity>_<description>`
- Examples:
  - `add_user_preferences_table`
  - `add_email_verification_fields`
  - `create_desa_model`
  - `add_soft_delete_to_penduduk`

### Reviewing Migrations
Before committing, always review:
- `prisma/migrations/<timestamp>_<name>/migration.sql` - Generated SQL
- Ensure no destructive operations without data migration
- Check for proper indexes and constraints

## Best Practices

### Do's ✅
- Use `migrate dev` for development
- Use `migrate deploy` for production
- Always backup production DB before deploying
- Test migrations on staging first
- Keep migrations small and focused

### Don'ts ❌
- Never edit existing migration files
- Never use `db push` in production
- Don't skip migration review
- Don't commit migration_lock.toml changes alone

## Handling Data Migrations

For schema changes requiring data transformation:

1. Create migration: `npm run db:migrate` (name it `migrate_...`)
2. Edit generated SQL to include data transformation
3. Test thoroughly on copy of production data

Example:
```sql
-- Add new column
ALTER TABLE "users" ADD COLUMN "preferences" JSONB DEFAULT '{}';

-- Migrate existing data
UPDATE "users" SET "preferences" = jsonb_build_object(
  'theme', 'light',
  'notifications', true
);
```

## Seeding Data

```bash
# Run seed after migrations
npm run db:seed

# Seed is idempotent (uses upsert)
# Safe to run multiple times
```

## CI/CD Integration

### GitHub Actions Example
```yaml
- name: Run Migrations
  run: npm run db:migrate:deploy
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

### Pre-deployment Checklist
- [ ] All migrations reviewed and tested
- [ ] Production database backed up
- [ ] Staging deployment successful
- [ ] Migration rollback plan documented

## Troubleshooting

### Migration Failed
```bash
# Check status
npm run db:migrate:status

# View migration history
npx prisma migrate status --schema prisma/schema.prisma
```

### Locked Migration
```bash
# If migration_lock.toml causes issues
# Check for running processes
# Manually release if needed (with caution)
```

### Drift Detection
```bash
# Check if database schema matches Prisma schema
npx prisma db pull --print
```

## Environment Variables

Required for migrations:
- `DATABASE_URL` - MySQL connection string
- `NODE_ENV` - Set to `production` for production deployments

## Rollback Procedure

Prisma doesn't support automatic rollback. For rollback:

1. Create a new migration that reverses changes
2. Or manually execute reverse SQL
3. Test rollback on staging first

```bash
# Create rollback migration
npm run db:migrate
# Name: rollback_<original_migration_name>
```

## Multi-Desa Schema Changes

When adding multi-desa support:

1. Add `Desa` model first
2. Add `desaId` to existing models with default
3. Create data migration to populate `desaId`
4. Make `desaId` required
5. Add indexes for performance

Example:
```prisma
model Desa {
  id        Int      @id @default(autoincrement())
  nama      String
  kode      String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users      User[]
  penduduk   Penduduk[]
  pengajuan  PengajuanPenduduk[]

  @@map("desa")
}
```

---

**Last Updated:** 2026-08-15  
**Version:** 1.0