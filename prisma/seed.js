const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Hash passwords
    const adminPassword = await bcrypt.hash('admin123', 12);
    const userPassword = await bcrypt.hash('user123', 12);

    try {
        // Buat admin default
        const admin = await prisma.user.upsert({
            where: { email: 'admin@datadesaku.com' },
            update: {},
            create: {
                email: 'admin@datadesaku.com',
                password: adminPassword,
                nama: 'Administrator DataDesaKu',
                role: 'ADMIN',
                isActive: true
            }
        });

        console.log('✅ Admin user created:', admin.email);

        // Buat user demo
        const user = await prisma.user.upsert({
            where: { email: 'user@datadesaku.com' },
            update: {},
            create: {
                email: 'user@datadesaku.com',
                password: userPassword,
                nama: 'User Demo DataDesaKu',
                role: 'USER',
                isActive: true
            }
        });

        console.log('✅ Demo user created:', user.email);

        console.log('\n🎉 Seeding completed successfully!');
        console.log('\n📋 Demo Accounts:');
        console.log('Admin: admin@datadesaku.com / admin123');
        console.log('User:  user@datadesaku.com / user123');

    } catch (error) {
        console.error('❌ Error seeding database:', error);
        throw error;
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });