# Social Preview & GitHub Repository Tips

Tips untuk membuat repository DataDesaKu terlihat lebih profesional di GitHub.

## 🖼️ Social Preview Image

GitHub Social Preview adalah gambar yang muncul saat repository di-share di social media.

### Requirements:
- **Size:** 1280 x 640px (2:1 ratio)
- **Format:** PNG or JPG
- **Max size:** 1MB

### How to Create:

**Option 1: Using Canva (Recommended)**
1. Go to [Canva.com](https://www.canva.com/)
2. Create new design → Custom size (1280 x 640px)
3. Design dengan:
   - Logo/icon DataDesaKu
   - Project name "DataDesaKu"
   - Tagline: "Sistem Pendataan Desa Digital"
   - Tech stack badges (Node.js, MySQL, Tailwind)
   - Color scheme: Sky blue (#0ea5e9)
4. Export as PNG

**Option 2: Using Figma**
- Similar process as Canva
- More customization options

**Option 3: Use Screenshot**
- Take screenshot of dashboard (1280 x 640px)
- Add overlay with project name & description

### How to Set:

1. Go to GitHub repository → **Settings**
2. Scroll down to **Social preview**
3. Click **Edit** → Upload image
4. Save

### Design Tips:
- Clean, professional design
- Include tech stack (Node.js, MySQL, Tailwind CSS)
- Show app screenshot or logo
- Use consistent color scheme (sky blue)
- Make text readable at small sizes

---

## 🏷️ GitHub Topics

Add relevant topics to help people discover your project.

### How to Add Topics:

1. Go to repository main page
2. Click ⚙️ gear icon next to "About"
3. Add topics (max 20):

**Recommended Topics:**
```
nodejs
express
mysql
prisma
tailwind-css
ejs
passport
authentication
desa
pendataan
village-data
indonesia
web-application
fullstack
socket-io
iot
rfid
arduino
esp8266
open-source
```

---

## 📝 Repository Description

Set a clear, concise description.

**Example:**
```
🏘️ Sistem Pendataan Desa Digital - Modern web application untuk manajemen data penduduk desa dengan RFID/NFC integration
```

### How to Set:

1. Go to repository → Settings → About (gear icon)
2. Enter description
3. Check ✅ boxes for:
   - Releases
   - Packages
   - Use topics
4. Add website URL (if deployed)

---

## 🌟 GitHub Badges

Badges make README look more professional.

### Essential Badges:

```markdown
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node.js](https://img.shields.io/badge/node.js-v18%2B-brightgreen)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)
![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)
```

### Dynamic Badges (from shields.io):

```markdown
![GitHub stars](https://img.shields.io/github/stars/fauzaro01/DataDesaKu?style=social)
![GitHub forks](https://img.shields.io/github/forks/fauzaro01/DataDesaKu?style=social)
![GitHub issues](https://img.shields.io/github/issues/fauzaro01/DataDesaKu)
![GitHub pull requests](https://img.shields.io/github/issues-pr/fauzaro01/DataDesaKu)
![GitHub last commit](https://img.shields.io/github/last-commit/fauzaro01/DataDesaKu)
![GitHub contributors](https://img.shields.io/github/contributors/fauzaro01/DataDesaKu)
```

### CI/CD Badge (GitHub Actions):

```markdown
![CI](https://github.com/fauzaro01/DataDesaKu/workflows/CI/badge.svg)
```

### Security Badge (if you use Snyk):

```markdown
![Known Vulnerabilities](https://snyk.io/test/github/fauzaro01/DataDesaKu/badge.svg)
```

---

## 📸 Screenshots

High-quality screenshots attract contributors and users.

### What to Screenshot:

1. **Dashboard Admin** - Main overview
2. **Data Penduduk** - Table view with data
3. **Form Input** - Add/edit resident form
4. **Kartu Identitas** - Digital ID card
5. **Mobile View** - Responsive design
6. **Login Page** - Authentication

### Screenshot Tips:

- Use consistent window size (1920x1080 recommended)
- Hide sensitive data (blur or use dummy data)
- Show application in action (filled forms, populated tables)
- Use browser dev tools for perfect responsive screenshots
- Add subtle shadows/borders to make images pop

### Tools for Screenshots:

- **Windows:** Snipping Tool, ShareX
- **Mac:** Command + Shift + 4
- **Browser:** Full Page Screen Capture extension
- **Professional:** Cleanshot X, Shottr

### Where to Place:

1. Create `docs/screenshots/` folder
2. Name files descriptively:
   - `dashboard-admin.png`
   - `data-penduduk.png`
   - `mobile-view.png`
3. Reference in README.md

---

## 🎬 Demo Video (Optional but Impressive)

### How to Create:

1. **Record screen** with:
   - OBS Studio (free, cross-platform)
   - Loom (easy, web-based)
   - QuickTime (Mac)
   - Windows Game Bar (Windows)

2. **What to show (3-5 minutes):**
   - Quick intro (15 sec)
   - Login process (30 sec)
   - Navigate dashboard (1 min)
   - Add new resident (1 min)
   - Show key features (1-2 min)
   - Arduino RFID scan demo (30 sec)
   - Outro (15 sec)

3. **Edit video:**
   - Add title screen
   - Add text overlays for key points
   - Remove mistakes/loading times
   - Add music (optional, low volume)

4. **Upload to YouTube:**
   - Title: "DataDesaKu - Sistem Pendataan Desa Digital | Demo"
   - Description: Project description + GitHub link
   - Tags: nodejs, web development, indonesia, desa, etc.

5. **Embed in README:**
   ```markdown
   [![Demo Video](https://img.youtube.com/vi/YOUR_VIDEO_ID/0.jpg)](https://www.youtube.com/watch?v=YOUR_VIDEO_ID)
   ```

---

## 🏆 GitHub Repository Settings

### Enable Discussions

1. Go to Settings → General
2. Scroll to Features
3. Check ✅ "Discussions"

Use for:
- Q&A
- Feature ideas
- Show and tell
- General questions

### Enable Sponsorship (Optional)

1. Create `.github/FUNDING.yml`
2. Add your sponsorship links:
   - GitHub Sponsors
   - Ko-fi
   - Patreon
   - Custom links

### Setup GitHub Pages (Optional)

For documentation hosting:

1. Settings → Pages
2. Source: Deploy from branch
3. Branch: `main` → `/docs`
4. Save

Access at: `https://fauzaro01.github.io/DataDesaKu`

### Enable Issues Templates

Already done! Make sure these exist:
- `.github/ISSUE_TEMPLATE/bug_report.md`
- `.github/ISSUE_TEMPLATE/feature_request.md`

### Enable PR Template

Already done! Make sure exists:
- `.github/pull_request_template.md`

---

## 🌍 Internationalization (Future)

For global reach, consider:

1. **English README.md** (primary)
2. **README.id.md** (Indonesian)
3. Add language switcher badge:
   ```markdown
   📖 Read this in: [English](README.md) | [Bahasa Indonesia](README.id.md)
   ```

---

## 📊 Add GitHub Insights

After a few commits, add:

### Contributor Graph:
```markdown
## Contributors

<a href="https://github.com/fauzaro01/DataDesaKu/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=fauzaro01/DataDesaKu" />
</a>
```

### Star History:
```markdown
## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=fauzaro01/DataDesaKu&type=Date)](https://star-history.com/#fauzaro01/DataDesaKu&Date)
```

---

## ✅ Pre-launch Checklist

Before making repository public:

- [ ] Remove all sensitive data (.env, API keys, passwords)
- [ ] Add comprehensive README.md
- [ ] Add LICENSE file
- [ ] Add CONTRIBUTING.md
- [ ] Add CODE_OF_CONDUCT.md
- [ ] Add SECURITY.md
- [ ] Setup .gitignore properly
- [ ] Add GitHub Actions CI/CD
- [ ] Add issue & PR templates
- [ ] Add screenshots
- [ ] Set repository description
- [ ] Add topics/tags
- [ ] Upload social preview image
- [ ] Test installation on fresh clone
- [ ] Proofread all documentation
- [ ] Add demo video (optional)
- [ ] Enable Discussions
- [ ] Pin important issues

---

## 🚀 After Launch

### Promote Your Project:

1. **Reddit:**
   - r/opensource
   - r/webdev
   - r/node
   - r/selfhosted

2. **Dev.to:** Write article about the project

3. **Twitter/X:** Share with hashtags #opensource #nodejs #webdev

4. **LinkedIn:** Professional announcement

5. **GitHub Topics:** Ensure discoverability

6. **Hacker News:** Show HN post (if project is mature)

### Respond to:
- GitHub stars ⭐ (thank contributors)
- Issues (within 48 hours)
- Pull requests (review & merge/comment)
- Discussions (be active in community)

---

**Remember:** A well-presented project attracts more contributors and users! 🚀
