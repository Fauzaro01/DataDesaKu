# Contributing to DataDesaKu

Terima kasih atas minat Anda untuk berkontribusi pada DataDesaKu! Kami menyambut kontribusi dari siapa saja.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Reporting Bugs](#reporting-bugs)
- [Suggesting Features](#suggesting-features)

## 📜 Code of Conduct

Project ini mengikuti prinsip:
- Hormati semua kontributor
- Kritik konstruktif terhadap kode, bukan orangnya
- Fokus pada apa yang terbaik untuk komunitas
- Terbuka terhadap kolaborasi dan pembelajaran

## 🚀 Getting Started

### Prerequisites

- Node.js v18+
- MySQL 8.0+
- Git
- Text editor (VS Code recommended)

### Setup Development Environment

1. **Fork repository** di GitHub

2. **Clone fork Anda:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/DataDesaKu.git
   cd DataDesaKu
   ```

3. **Add upstream remote:**
   ```bash
   git remote add upstream https://github.com/fauzaro01/DataDesaKu.git
   ```

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Setup database:**
   ```bash
   # Copy .env.example
   cp .env.example .env
   
   # Edit .env dengan database credentials Anda
   
   # Generate Prisma client & migrate
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

6. **Build Tailwind CSS:**
   ```bash
   npm run tailwind
   ```

7. **Run development server:**
   ```bash
   npm run dev
   ```

8. **Open browser:** `http://localhost:3000`

## 🔄 Development Workflow

### Branching Strategy

- `main` - Production-ready code
- `develop` - Integration branch untuk features (jika ada)
- `feature/xxx` - Feature development
- `bugfix/xxx` - Bug fixes
- `hotfix/xxx` - Urgent production fixes

### Working on a Feature

1. **Sync dengan upstream:**
   ```bash
   git checkout main
   git pull upstream main
   ```

2. **Buat branch baru:**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Develop & commit:**
   ```bash
   git add .
   git commit -m "feat: add your feature"
   ```

4. **Push ke fork Anda:**
   ```bash
   git push origin feature/your-feature-name
   ```

5. **Buat Pull Request** dari fork Anda ke repository utama

## 💻 Coding Standards

### JavaScript/Node.js

- Use ES6+ syntax
- Async/await over callbacks
- Destructuring where appropriate
- Arrow functions untuk callbacks sederhana

**Example:**
```javascript
// Good
const getPendudukById = async (id) => {
  const penduduk = await prisma.penduduk.findUnique({ where: { id } });
  return penduduk;
};

// Bad
function getPendudukById(id, callback) {
  prisma.penduduk.findUnique({ where: { id } }, function(err, result) {
    callback(err, result);
  });
}
```

### EJS Templates

- Proper indentation (2 spaces)
- Use partials untuk reusable components
- Escape user input: `<%= data %>` (auto-escaped)
- Raw HTML only when necessary: `<%- html %>`

### CSS/Tailwind

- Use Tailwind utility classes
- Custom CSS hanya untuk yang tidak bisa di-cover Tailwind
- Mobile-first approach
- Consistent spacing (multiples of 4)

### Database Queries

- Use Prisma ORM, avoid raw SQL
- Always handle errors
- Use transactions untuk multiple writes
- Index foreign keys

**Example:**
```javascript
// Good
const result = await prisma.$transaction(async (tx) => {
  const user = await tx.user.create({ data: userData });
  const penduduk = await tx.penduduk.create({ 
    data: { ...pendudukData, userId: user.id } 
  });
  return { user, penduduk };
});

// Bad - No error handling, separate queries
const user = await prisma.user.create({ data: userData });
const penduduk = await prisma.penduduk.create({ data: pendudukData });
```

## 📝 Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, no logic change)
- `refactor`: Code restructuring
- `perf`: Performance improvement
- `test`: Add/update tests
- `chore`: Build process, dependencies

### Examples:
```bash
feat(auth): add password reset functionality
fix(penduduk): resolve duplicate NIK validation
docs(readme): update installation steps
refactor(api): simplify error handling middleware
```

## 🔀 Pull Request Process

### Before Submitting

1. ✅ Ensure code follows coding standards
2. ✅ Update documentation jika ada perubahan API/features
3. ✅ Test secara lokal
4. ✅ Rebase dengan `main` terbaru
5. ✅ Commit messages mengikuti convention

### PR Title Format

```
<type>: Brief description (max 70 chars)
```

Example: `feat: add export to Excel feature`

### PR Description Template

```markdown
## Description
Brief summary of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Changes Made
- Change 1
- Change 2

## Testing Done
- Test case 1
- Test case 2

## Screenshots (if applicable)
[Add screenshots here]

## Related Issues
Closes #123
```

### Review Process

1. At least 1 maintainer approval required
2. All CI checks must pass
3. No merge conflicts
4. Documentation updated (if needed)

## 🐛 Reporting Bugs

Use GitHub Issues dengan template Bug Report:

**Required Info:**
- Bug description
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment (OS, Node version, MySQL version)
- Screenshots/logs

## 💡 Suggesting Features

Use GitHub Issues dengan template Feature Request:

**Required Info:**
- Feature description
- Use case / problem it solves
- Proposed solution
- Alternatives considered
- Mockups/diagrams (if applicable)

## 🧪 Testing

### Run Tests
```bash
# Coming soon - test framework setup
npm test
```

### Manual Testing Checklist
- [ ] Authentication flow (login/register/logout)
- [ ] CRUD operations untuk penduduk
- [ ] Role-based access (Admin, Operator, Warga)
- [ ] File upload (foto penduduk)
- [ ] Pengajuan workflow
- [ ] Real-time updates (Socket.IO)
- [ ] API endpoints
- [ ] IoT integration (jika menggunakan Arduino)

## 📚 Resources

- [Express.js Documentation](https://expressjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [EJS Documentation](https://ejs.co/)
- [Socket.IO Documentation](https://socket.io/docs/)

## 🙋 Questions?

- Open a GitHub Discussion
- Tag maintainer di issue/PR
- Email: [Your contact email]

## 🎉 Recognition

Contributors will be added to README. Thank you untuk kontribusi Anda!

---

**Happy Coding! 🚀**
